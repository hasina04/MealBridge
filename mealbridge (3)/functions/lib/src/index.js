"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.confirmDeliveryWithOtp = exports.confirmPickupWithOtp = exports.getAuthorizedDeliveryOtp = exports.acceptDeliveryTask = exports.acceptDonationRequest = exports.setAdminRoleClaim = void 0;
const crypto_1 = __importDefault(require("crypto"));
const admin = __importStar(require("firebase-admin"));
const firestore_1 = require("firebase-admin/firestore");
const v2_1 = require("firebase-functions/v2");
const https_1 = require("firebase-functions/v2/https");
admin.initializeApp();
(0, v2_1.setGlobalOptions)({ region: process.env.FUNCTIONS_REGION || 'asia-southeast1' });
const FIRESTORE_DATABASE_ID = process.env.FIRESTORE_DATABASE_ID ||
    'ai-studio-mealbridge-d6a94ade-aa0b-4871-8e8c-f3408dc86d18';
const db = (0, firestore_1.getFirestore)(admin.app(), FIRESTORE_DATABASE_ID);
const OTP_SECRET = process.env.OTP_VAULT_SECRET ||
    crypto_1.default.createHash('sha256').update(process.env.GCLOUD_PROJECT || 'mealbridge-otp-secret').digest('hex');
function getVaultKey() {
    return crypto_1.default.createHash('sha256').update(OTP_SECRET).digest();
}
function generateSixDigitOtp() {
    return String(crypto_1.default.randomInt(100000, 999999));
}
function hashOtp(otp) {
    return crypto_1.default.createHmac('sha256', getVaultKey()).update(otp).digest('hex');
}
function verifyOtpHash(otp, expectedHash) {
    const candidate = Buffer.from(hashOtp(otp), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    if (candidate.length !== expected.length)
        return false;
    return crypto_1.default.timingSafeEqual(candidate, expected);
}
function encryptOtp(otp) {
    const iv = crypto_1.default.randomBytes(12);
    const cipher = crypto_1.default.createCipheriv('aes-256-gcm', getVaultKey(), iv);
    const encrypted = Buffer.concat([cipher.update(otp, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}
function decryptOtp(payload) {
    try {
        const [ivHex, tagHex, dataHex] = payload.split(':');
        if (!ivHex || !tagHex || !dataHex)
            return null;
        const decipher = crypto_1.default.createDecipheriv('aes-256-gcm', getVaultKey(), Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        return Buffer.concat([
            decipher.update(Buffer.from(dataHex, 'hex')),
            decipher.final(),
        ]).toString('utf8');
    }
    catch {
        return null;
    }
}
async function createNotification(userId, title, message, type, relatedRecordId) {
    const id = `ntf_${crypto_1.default.randomUUID()}`;
    await db.collection('notifications').doc(id).set({
        notificationId: id,
        userId,
        title,
        message,
        type,
        relatedRecordId: relatedRecordId || '',
        isRead: false,
        createdAt: new Date().toISOString(),
    });
}
// 1. Admin Custom Claims Management (Only callable by existing Admins)
exports.setAdminRoleClaim = (0, https_1.onCall)(async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
        throw new https_1.HttpsError('permission-denied', 'Only administrators can assign admin claims.');
    }
    const targetUid = String(request.data?.targetUid || '').trim();
    const grant = Boolean(request.data?.grant);
    if (!targetUid) {
        throw new https_1.HttpsError('invalid-argument', 'targetUid is required.');
    }
    await admin.auth().setCustomUserClaims(targetUid, { admin: grant });
    const now = new Date().toISOString();
    if (grant) {
        await db.collection('admins').doc(targetUid).set({
            uid: targetUid,
            grantedBy: request.auth.uid,
            createdAt: now,
        });
        await db.collection('users').doc(targetUid).set({
            role: 'admin',
            verificationStatus: 'verified',
            updatedAt: now,
        }, { merge: true });
    }
    else {
        await db.collection('admins').doc(targetUid).delete();
    }
    const logId = `log_${crypto_1.default.randomUUID()}`;
    await db.collection('admin_logs').doc(logId).set({
        logId,
        adminId: request.auth.uid,
        adminEmail: request.auth.token.email || '',
        action: grant ? 'GRANT_ADMIN_CLAIM' : 'REVOKE_ADMIN_CLAIM',
        targetType: 'user',
        targetId: targetUid,
        details: `Custom admin claim set to ${grant}`,
        createdAt: now,
    });
    return { ok: true, targetUid, admin: grant };
});
// 2. Atomic Donation Request Acceptance & Quantity Allocation
exports.acceptDonationRequest = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const donorUid = request.auth.uid;
    const requestId = String(request.data?.requestId || '').trim();
    const allocatedQtyInput = request.data?.allocatedQuantity;
    if (!requestId) {
        throw new https_1.HttpsError('invalid-argument', 'requestId is required.');
    }
    const reqRef = db.collection('requests').doc(requestId);
    const result = await db.runTransaction(async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Request record not found.');
        }
        const reqData = reqSnap.data();
        if (reqData.donorId !== donorUid) {
            throw new https_1.HttpsError('permission-denied', 'Only the listing donor can approve this request.');
        }
        if (reqData.status !== 'Pending') {
            throw new https_1.HttpsError('failed-precondition', 'Only Pending requests can be accepted.');
        }
        const donRef = db.collection('donations').doc(reqData.donationId);
        const donSnap = await tx.get(donRef);
        if (!donSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Parent donation not found.');
        }
        const donData = donSnap.data();
        if (new Date(donData.collectionDeadline).getTime() <= Date.now()) {
            tx.update(donRef, { status: 'Expired', updatedAt: new Date().toISOString() });
            throw new https_1.HttpsError('failed-precondition', 'Donation listing has expired.');
        }
        const allocatedQty = typeof allocatedQtyInput !== 'undefined'
            ? Number(allocatedQtyInput)
            : Number(reqData.requestedQuantity);
        if (!Number.isFinite(allocatedQty) || allocatedQty <= 0 || allocatedQty > reqData.requestedQuantity) {
            throw new https_1.HttpsError('invalid-argument', 'Invalid allocated quantity.');
        }
        if (allocatedQty > donData.availableQuantity) {
            throw new https_1.HttpsError('failed-precondition', 'Requested allocation exceeds remaining available quantity.');
        }
        const now = new Date().toISOString();
        const nextAvail = Number((donData.availableQuantity - allocatedQty).toFixed(2));
        const allocatedServings = Math.max(1, Math.round((allocatedQty / donData.quantity) * donData.servings));
        tx.update(donRef, {
            availableQuantity: nextAvail,
            status: nextAvail === 0 ? 'Accepted' : 'Available',
            updatedAt: now,
        });
        tx.update(reqRef, {
            allocatedQuantity: allocatedQty,
            requestedServings: allocatedServings,
            donorConfirmedMethod: true,
            status: 'Accepted',
            updatedAt: now,
        });
        let deliveryId = null;
        if (reqData.fulfilmentMethod === 'volunteer_delivery') {
            const receiverSnap = await tx.get(db.collection('users').doc(reqData.receiverId));
            const receiverData = receiverSnap.exists ? receiverSnap.data() : {};
            deliveryId = `del_${crypto_1.default.randomUUID()}`;
            tx.set(db.collection('deliveries').doc(deliveryId), {
                deliveryId,
                requestId,
                donationId: donData.donationId,
                donorId: donData.donorId,
                receiverId: reqData.receiverId,
                volunteerId: null,
                volunteerName: null,
                foodName: donData.foodName,
                quantity: allocatedQty,
                quantityUnit: donData.quantityUnit,
                servings: allocatedServings,
                pickupLocation: donData.pickupLocation,
                pickupCity: donData.pickupCity || '',
                destination: receiverData.address || 'Verified NGO Address',
                destinationCity: receiverData.city || '',
                collectionDeadline: donData.collectionDeadline,
                pickupStatus: 'Pending',
                deliveryStatus: 'Pending',
                createdAt: now,
                updatedAt: now,
            });
        }
        return {
            requestId,
            donationId: donData.donationId,
            receiverId: reqData.receiverId,
            donorOrganization: donData.donorOrganization,
            foodName: donData.foodName,
            allocatedQty,
            quantityUnit: donData.quantityUnit,
            deliveryId,
        };
    });
    await createNotification(result.receiverId, 'Food Request Accepted', `${result.donorOrganization} approved ${result.allocatedQty} ${result.quantityUnit} of ${result.foodName}.`, 'request', result.requestId);
    return result;
});
// 3. Volunteer Accepts Delivery Task & Generates Secure Pickup OTP
exports.acceptDeliveryTask = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const volunteerUid = request.auth.uid;
    const deliveryId = String(request.data?.deliveryId || '').trim();
    if (!deliveryId) {
        throw new https_1.HttpsError('invalid-argument', 'deliveryId is required.');
    }
    const volSnap = await db.collection('users').doc(volunteerUid).get();
    if (!volSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Volunteer profile not found.');
    }
    const volData = volSnap.data();
    if (volData.role !== 'volunteer' || volData.verificationStatus !== 'verified' || volData.isSuspended) {
        throw new https_1.HttpsError('permission-denied', 'Only verified active volunteers can accept delivery tasks.');
    }
    if (!volData.isAvailable) {
        throw new https_1.HttpsError('failed-precondition', 'Switch your availability to Available first.');
    }
    const settingsSnap = await db.collection('settings').doc('platform').get();
    const otpExpiryMinutes = settingsSnap.exists
        ? Number(settingsSnap.data()?.otpExpiryMinutes || 240)
        : 240;
    const delRef = db.collection('deliveries').doc(deliveryId);
    const otpRef = db.collection('delivery_otps').doc(deliveryId);
    const txResult = await db.runTransaction(async (tx) => {
        const delSnap = await tx.get(delRef);
        if (!delSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Delivery task not found.');
        }
        const delData = delSnap.data();
        if (delData.deliveryStatus !== 'Pending' || delData.volunteerId) {
            throw new https_1.HttpsError('already-exists', 'Delivery task has already been claimed.');
        }
        const now = new Date().toISOString();
        const pickupOtp = generateSixDigitOtp();
        const expiresAt = new Date(Date.now() + otpExpiryMinutes * 60 * 1000).toISOString();
        tx.update(delRef, {
            volunteerId: volunteerUid,
            volunteerName: volData.name,
            pickupStatus: 'Accepted',
            deliveryStatus: 'Accepted',
            updatedAt: now,
        });
        tx.set(otpRef, {
            deliveryId,
            donorId: delData.donorId,
            receiverId: delData.receiverId,
            volunteerId: volunteerUid,
            pickupOtpHash: hashOtp(pickupOtp),
            pickupOtpEncrypted: encryptOtp(pickupOtp),
            pickupOtpExpiresAt: expiresAt,
            pickupAttempts: 0,
            deliveryOtpHash: null,
            deliveryOtpEncrypted: null,
            deliveryOtpExpiresAt: null,
            deliveryAttempts: 0,
            updatedAt: now,
        });
        return {
            donorId: delData.donorId,
            receiverId: delData.receiverId,
            foodName: delData.foodName,
        };
    });
    await createNotification(txResult.donorId, 'Volunteer Assigned for Pickup', `${volData.name} accepted delivery of ${txResult.foodName}. Share your Pickup OTP at handoff.`, 'delivery', deliveryId);
    await createNotification(txResult.receiverId, 'Volunteer Assigned', `${volData.name} will deliver ${txResult.foodName}.`, 'delivery', deliveryId);
    return { ok: true, deliveryId };
});
// 4. Role-Scoped OTP Retrieval (Donor sees Pickup OTP; Receiver sees Delivery OTP)
exports.getAuthorizedDeliveryOtp = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const uid = request.auth.uid;
    const deliveryId = String(request.data?.deliveryId || '').trim();
    if (!deliveryId) {
        throw new https_1.HttpsError('invalid-argument', 'deliveryId is required.');
    }
    const otpSnap = await db.collection('delivery_otps').doc(deliveryId).get();
    if (!otpSnap.exists) {
        return { pickupOtp: null, deliveryOtp: null };
    }
    const data = otpSnap.data();
    const pickupOtp = data.donorId === uid && data.pickupOtpEncrypted ? decryptOtp(data.pickupOtpEncrypted) : null;
    const deliveryOtp = data.receiverId === uid && data.deliveryOtpEncrypted
        ? decryptOtp(data.deliveryOtpEncrypted)
        : null;
    return { pickupOtp, deliveryOtp };
});
// 5. Volunteer Confirms Pickup with Donor's 6-Digit OTP
exports.confirmPickupWithOtp = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const volunteerUid = request.auth.uid;
    const deliveryId = String(request.data?.deliveryId || '').trim();
    const otp = String(request.data?.otp || '').trim();
    if (!deliveryId || !/^\d{6}$/.test(otp)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid deliveryId and 6-digit OTP are required.');
    }
    const settingsSnap = await db.collection('settings').doc('platform').get();
    const otpExpiryMinutes = settingsSnap.exists
        ? Number(settingsSnap.data()?.otpExpiryMinutes || 240)
        : 240;
    const delRef = db.collection('deliveries').doc(deliveryId);
    const otpRef = db.collection('delivery_otps').doc(deliveryId);
    const txResult = await db.runTransaction(async (tx) => {
        const [delSnap, otpSnap] = await Promise.all([tx.get(delRef), tx.get(otpRef)]);
        if (!delSnap.exists || !otpSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Delivery or OTP record not found.');
        }
        const delData = delSnap.data();
        const otpData = otpSnap.data();
        if (delData.volunteerId !== volunteerUid) {
            throw new https_1.HttpsError('permission-denied', 'Only the assigned volunteer can confirm pickup.');
        }
        if (delData.pickupConfirmedAt) {
            throw new https_1.HttpsError('failed-precondition', 'Pickup was already confirmed.');
        }
        if (!otpData.pickupOtpHash || new Date(otpData.pickupOtpExpiresAt).getTime() < Date.now()) {
            throw new https_1.HttpsError('deadline-exceeded', 'Pickup OTP has expired.');
        }
        if ((otpData.pickupAttempts || 0) >= 5) {
            throw new https_1.HttpsError('resource-exhausted', 'Maximum OTP attempts exceeded.');
        }
        if (!verifyOtpHash(otp, otpData.pickupOtpHash)) {
            tx.update(otpRef, { pickupAttempts: (otpData.pickupAttempts || 0) + 1 });
            throw new https_1.HttpsError('permission-denied', 'Incorrect Pickup OTP.');
        }
        const now = new Date().toISOString();
        const deliveryOtp = generateSixDigitOtp();
        const expiresAt = new Date(Date.now() + otpExpiryMinutes * 60 * 1000).toISOString();
        tx.update(delRef, {
            pickupStatus: 'Picked Up',
            deliveryStatus: 'Picked Up',
            pickupConfirmedAt: now,
            updatedAt: now,
        });
        tx.update(otpRef, {
            pickupOtpHash: null,
            pickupOtpEncrypted: null,
            deliveryOtpHash: hashOtp(deliveryOtp),
            deliveryOtpEncrypted: encryptOtp(deliveryOtp),
            deliveryOtpExpiresAt: expiresAt,
            deliveryAttempts: 0,
            updatedAt: now,
        });
        tx.update(db.collection('requests').doc(delData.requestId), {
            status: 'Picked Up',
            updatedAt: now,
        });
        return {
            donorId: delData.donorId,
            receiverId: delData.receiverId,
            foodName: delData.foodName,
        };
    });
    await createNotification(txResult.donorId, 'Food Picked Up', `Volunteer confirmed pickup of ${txResult.foodName} with OTP.`, 'delivery', deliveryId);
    await createNotification(txResult.receiverId, 'Delivery Picked Up — Delivery OTP Ready', `Your Delivery OTP for ${txResult.foodName} is now active on your Delivery Tracking page.`, 'delivery', deliveryId);
    return { ok: true, deliveryId };
});
// 6. Confirm Delivery Using Second 6-Digit OTP & Complete Transaction
exports.confirmDeliveryWithOtp = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const callerUid = request.auth.uid;
    const deliveryId = String(request.data?.deliveryId || '').trim();
    const otp = String(request.data?.otp || '').trim();
    if (!deliveryId || !/^\d{6}$/.test(otp)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid deliveryId and 6-digit OTP are required.');
    }
    const delRef = db.collection('deliveries').doc(deliveryId);
    const otpRef = db.collection('delivery_otps').doc(deliveryId);
    const txResult = await db.runTransaction(async (tx) => {
        const [delSnap, otpSnap] = await Promise.all([tx.get(delRef), tx.get(otpRef)]);
        if (!delSnap.exists || !otpSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Delivery or OTP record not found.');
        }
        const delData = delSnap.data();
        const otpData = otpSnap.data();
        if (delData.volunteerId !== callerUid && delData.receiverId !== callerUid) {
            throw new https_1.HttpsError('permission-denied', 'Not authorized to confirm this delivery.');
        }
        if (!delData.pickupConfirmedAt) {
            throw new https_1.HttpsError('failed-precondition', 'Pickup must be confirmed first.');
        }
        if (delData.deliveryStatus === 'Completed') {
            throw new https_1.HttpsError('failed-precondition', 'Delivery is already completed.');
        }
        if (!otpData.deliveryOtpHash || new Date(otpData.deliveryOtpExpiresAt).getTime() < Date.now()) {
            throw new https_1.HttpsError('deadline-exceeded', 'Delivery OTP has expired.');
        }
        if ((otpData.deliveryAttempts || 0) >= 5) {
            throw new https_1.HttpsError('resource-exhausted', 'Maximum Delivery OTP attempts exceeded.');
        }
        if (!verifyOtpHash(otp, otpData.deliveryOtpHash)) {
            tx.update(otpRef, { deliveryAttempts: (otpData.deliveryAttempts || 0) + 1 });
            throw new https_1.HttpsError('permission-denied', 'Incorrect Delivery OTP.');
        }
        const now = new Date().toISOString();
        tx.update(delRef, {
            deliveryStatus: 'Completed',
            deliveredAt: now,
            updatedAt: now,
        });
        tx.update(otpRef, {
            deliveryOtpHash: null,
            deliveryOtpEncrypted: null,
            updatedAt: now,
        });
        tx.update(db.collection('requests').doc(delData.requestId), {
            status: 'Completed',
            updatedAt: now,
        });
        const donRef = db.collection('donations').doc(delData.donationId);
        const donSnap = await tx.get(donRef);
        if (donSnap.exists && donSnap.data().availableQuantity === 0) {
            tx.update(donRef, { status: 'Completed', updatedAt: now });
        }
        const impactId = `imp_${crypto_1.default.randomUUID()}`;
        tx.set(db.collection('impact_records').doc(impactId), {
            impactId,
            donationId: delData.donationId,
            requestId: delData.requestId,
            deliveryId,
            donorId: delData.donorId,
            receiverId: delData.receiverId,
            volunteerId: delData.volunteerId,
            quantityDistributed: delData.quantity,
            quantityUnit: delData.quantityUnit,
            servingsDistributed: delData.servings,
            fulfilmentMethod: 'volunteer_delivery',
            completedAt: now,
        });
        return {
            requestId: delData.requestId,
            donorId: delData.donorId,
            receiverId: delData.receiverId,
            volunteerId: delData.volunteerId,
            foodName: delData.foodName,
            servings: delData.servings,
        };
    });
    const recipients = [txResult.donorId, txResult.receiverId];
    if (txResult.volunteerId)
        recipients.push(txResult.volunteerId);
    await Promise.all(recipients.map((uid) => createNotification(uid, 'Delivery Completed — Share Feedback', `The delivery of ${txResult.foodName} (${txResult.servings} servings) is Completed. You can now submit feedback.`, 'feedback', txResult.requestId)));
    return { ok: true, deliveryId };
});
//# sourceMappingURL=index.js.map