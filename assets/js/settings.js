import { functionsEndpoint } from "./firebase-functions.js";
import { auth, db } from "@config/firebase-config.js";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
    EmailAuthProvider,
    onAuthStateChanged,
    reauthenticateWithCredential,
    updateProfile,
    getIdToken
} from "firebase/auth";

/* Theme handled by shared-layout.js */

const notificationsToggle = document.querySelector('#notificationsToggle');
const autoSaveToggle = document.querySelector('#autoSaveToggle');
const saveSettingsBtn = document.querySelector('#saveSettingsBtn');
const passwordChangeModal = document.querySelector('#passwordChangeModal');
const passwordChangeForm = document.querySelector('#passwordChangeForm');
const passwordChangeStatus = document.querySelector('#passwordChangeStatus');
const submitPasswordChange = document.querySelector('#submitPasswordChange');
let previousBodyOverflow = '';
let passwordContextGeneration=0;
let passwordRequestId=null, passwordRequestActor=null, passwordRequestPending=false;
window.addEventListener('pagehide',()=>{passwordContextGeneration++;passwordChangeForm?.reset();passwordRequestActor=null;});

const profileEditForm = document.querySelector('#profileEditForm');
const profileDisplayNameInput = document.querySelector('#profileDisplayNameInput');
const profileEditStatus = document.querySelector('#profileEditStatus');
const saveProfileButton = document.querySelector('#saveProfileButton');
const editProfileButton = document.querySelector('#editProfileButton');
const profileGenderInput = document.querySelector('#profileGenderInput');
const profilePictureInput = document.querySelector('#profilePictureInput');
const profilePicturePreview = document.querySelector('#profilePicturePreview');
const resetProfilePictureButton = document.querySelector('#resetProfilePicture');
const PROFILE_GENDER_KEY = 'casetrack-profile-avatar-gender';
const PROFILE_IMAGE_KEY = 'casetrack-profile-avatar-image';
let profileUser = null;
let selectedProfileImage = '';

function readProfileGender() {
    try { return localStorage.getItem(PROFILE_GENDER_KEY) === 'male' ? 'male' : 'female'; }
    catch { return 'female'; }
}

function readProfileImage() {
    try { return localStorage.getItem(PROFILE_IMAGE_KEY) || ''; }
    catch { return ''; }
}

function avatarImageFor(gender = readProfileGender()) {
    return new URL(gender === 'male' ? '../images/profile-avatar-male.png' : '../images/profile-avatar-female.png', import.meta.url).href;
}

function applySettingsAvatar() {
    const imageUrl = readProfileImage() || avatarImageFor();
    if (profilePicturePreview) profilePicturePreview.src = imageUrl;
    const summaryAvatar = document.querySelector('#settingsProfileInitials');
    if (summaryAvatar) {
        summaryAvatar.textContent = '';
        summaryAvatar.style.backgroundImage = `url("${imageUrl}")`;
        summaryAvatar.style.backgroundPosition = 'center';
        summaryAvatar.style.backgroundSize = 'cover';
        summaryAvatar.style.border = '0';
    }
}

profileGenderInput?.addEventListener('change', () => {
    if (!selectedProfileImage && profilePicturePreview) profilePicturePreview.src = avatarImageFor(profileGenderInput.value);
});

profilePictureInput?.addEventListener('change', async () => {
    const file = profilePictureInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        if (profileEditStatus) profileEditStatus.textContent = 'Choose an image file.';
        profilePictureInput.value = '';
        return;
    }
    try {
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement('canvas');
        const size = 256;
        const scale = Math.min(size / bitmap.width, size / bitmap.height);
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        selectedProfileImage = canvas.toDataURL('image/jpeg', 0.82);
        if (profilePicturePreview) profilePicturePreview.src = selectedProfileImage;
        if (profileEditStatus) profileEditStatus.textContent = '';
    } catch (error) {
        console.error('Could not load profile picture:', error);
        if (profileEditStatus) profileEditStatus.textContent = 'Could not load that image. Try another photo.';
    }
});

resetProfilePictureButton?.addEventListener('click', () => {
    selectedProfileImage = '';
    if (profilePictureInput) profilePictureInput.value = '';
    if (profilePicturePreview) profilePicturePreview.src = avatarImageFor(profileGenderInput?.value || readProfileGender());
});

function setProfileName(name) {
    const normalizedName = name.trim() || 'User';
    const initials = normalizedName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
    const profileName = document.querySelector('#settingsProfileName');
    const profileInitials = document.querySelector('#settingsProfileInitials');
    if (profileName) profileName.textContent = normalizedName;
    if (profileInitials) profileInitials.textContent = initials || 'U';
    applySettingsAvatar();

    // Keep the shared header and its profile menu current on this page.
    const headerName = document.querySelector('#userDisplayName');
    const headerAvatar = document.querySelector('#userAvatar');
    const menuName = document.querySelector('.pd-name');
    const menuAvatar = document.querySelector('.pd-avatar');
    if (headerName) headerName.textContent = normalizedName;
    if (headerAvatar) headerAvatar.textContent = initials || 'U';
    if (menuName) menuName.textContent = normalizedName;
    if (menuAvatar) menuAvatar.textContent = initials || 'U';
}

onAuthStateChanged(auth, user => {
    passwordContextGeneration++;passwordRequestId=null;passwordRequestActor=null;passwordChangeForm?.reset();
    profileUser = user;
    void loadPreferences(user);
    if (!user) return;
    if (editProfileButton) editProfileButton.disabled = false;
    setProfileName(user.displayName || 'User');
    const email = document.querySelector('#settingsProfileEmail');
    if (email) email.textContent = user.email || 'Email unavailable';
    if (profileDisplayNameInput) profileDisplayNameInput.value = user.displayName || '';
    if (profileGenderInput) profileGenderInput.value = readProfileGender();
    selectedProfileImage = readProfileImage();
    applySettingsAvatar();
});

editProfileButton?.addEventListener('click', () => {
    if (!profileUser || !profileEditForm) return;
    if (profileDisplayNameInput) profileDisplayNameInput.value = profileUser.displayName || '';
    if (profileGenderInput) profileGenderInput.value = readProfileGender();
    selectedProfileImage = readProfileImage();
    applySettingsAvatar();
    if (profileEditStatus) profileEditStatus.textContent = '';
    profileEditForm.hidden = false;
    editProfileButton.hidden = true;
    profileDisplayNameInput?.focus();
});

document.querySelector('#cancelProfileEdit')?.addEventListener('click', () => {
    profileEditForm.hidden = true;
    editProfileButton.hidden = false;
    if (profileEditStatus) profileEditStatus.textContent = '';
    editProfileButton.focus();
});

profileEditForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const user = auth.currentUser;
    const displayName = profileDisplayNameInput?.value.trim() || '';
    if (!user || user.uid !== profileUser?.uid) {
        if (profileEditStatus) profileEditStatus.textContent = 'Your session is unavailable. Sign in again and retry.';
        return;
    }
    if (!displayName) {
        profileDisplayNameInput?.setCustomValidity('Enter a display name.');
        profileDisplayNameInput?.reportValidity();
        profileDisplayNameInput?.setCustomValidity('');
        return;
    }

    saveProfileButton.disabled = true;
    if (profileEditStatus) profileEditStatus.textContent = 'Saving profile…';
    try {
        try {
            localStorage.setItem(PROFILE_GENDER_KEY, profileGenderInput?.value === 'male' ? 'male' : 'female');
            if (selectedProfileImage) localStorage.setItem(PROFILE_IMAGE_KEY, selectedProfileImage);
            else localStorage.removeItem(PROFILE_IMAGE_KEY);
        } catch {
            throw new Error('Could not save profile picture in this browser.');
        }
        await updateProfile(user, { displayName });
        window.dispatchEvent(new StorageEvent('storage', { key: PROFILE_GENDER_KEY }));
        window.dispatchEvent(new StorageEvent('storage', { key: PROFILE_IMAGE_KEY }));
        applySettingsAvatar();
        setProfileName(displayName);
        profileEditForm.hidden = true;
        editProfileButton.hidden = false;
        if (profileEditStatus) profileEditStatus.textContent = 'Profile updated.';
        editProfileButton.focus();
    } catch (error) {
        console.error('Error updating profile:', error);
        if (profileEditStatus) {
            profileEditStatus.textContent = error.code === 'auth/requires-recent-login'
                ? 'Please sign in again, then retry the profile change.'
                : 'Could not update your profile. Check your sign-in and try again.';
        }
    } finally {
        saveProfileButton.disabled = false;
    }
});

function openPasswordChange() {
    if (!passwordChangeModal) return;
    passwordChangeForm?.reset();
    if (passwordChangeStatus) passwordChangeStatus.textContent = '';
    passwordChangeModal.classList.add('show');
    passwordChangeModal.setAttribute('aria-hidden', 'false');
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.getElementById('currentPassword')?.focus();
}

function closePasswordChange() {
    passwordContextGeneration++;passwordChangeForm?.reset();
    if (!passwordChangeModal) return;
    passwordChangeModal.classList.remove('show');
    passwordChangeModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousBodyOverflow;
}

document.getElementById('openPasswordChange')?.addEventListener('click', openPasswordChange);
document.getElementById('closePasswordChange')?.addEventListener('click', closePasswordChange);
document.getElementById('cancelPasswordChange')?.addEventListener('click', closePasswordChange);
passwordChangeModal?.addEventListener('click', event => {
    if (event.target === passwordChangeModal) closePasswordChange();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && passwordChangeModal?.classList.contains('show')) closePasswordChange();
});

passwordChangeForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const user = auth.currentUser;
    const generation=passwordContextGeneration;
    const currentPassword = document.getElementById('currentPassword')?.value || '';
    const newPassword = document.getElementById('newPassword')?.value || '';
    const confirmPassword = document.getElementById('confirmPassword')?.value || '';
    if (!user?.email) {
        if (passwordChangeStatus) passwordChangeStatus.textContent = 'Password changes are unavailable for this sign-in method.';
        return;
    }
    if (newPassword !== confirmPassword) {
        if (passwordChangeStatus) passwordChangeStatus.textContent = 'New passwords do not match.';
        return;
    }
    if(passwordRequestPending)return;
    passwordRequestPending=true;
    submitPasswordChange.disabled = true;
    if (passwordChangeStatus) passwordChangeStatus.textContent = 'Updating password…';
    try {
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
        if(auth.currentUser?.uid!==user.uid||generation!==passwordContextGeneration)throw new Error('session_changed');
        if(passwordRequestActor!==user.uid){passwordRequestId=crypto.randomUUID();passwordRequestActor=user.uid;}
        const token=await getIdToken(user,true);
        const response=await fetch(functionsEndpoint('changeOwnPassword'),{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,'Idempotency-Key':passwordRequestId},body:JSON.stringify({requestId:passwordRequestId,newPassword})});
        const result=await response.json();
        if(auth.currentUser?.uid!==user.uid||generation!==passwordContextGeneration||passwordRequestActor!==user.uid)return;
        if(response.ok&&result.phase==='completed'){passwordRequestId=null;passwordRequestActor=null;passwordChangeStatus.textContent='The earlier request already completed. This submission did not change the password.';return;}
        if(!response.ok||result.completed!==true)throw new Error('password_change_not_confirmed');
        passwordRequestId=null;passwordRequestActor=null;
        if (passwordChangeStatus) passwordChangeStatus.textContent = 'Password updated successfully.';
        passwordChangeForm.reset();
        setTimeout(closePasswordChange, 1000);
    } catch (error) {
        if(auth.currentUser?.uid!==user.uid)return;
        const message = ['auth/wrong-password', 'auth/invalid-credential'].includes(error.code)
            ? 'Current password is incorrect.'
            : error.code === 'auth/weak-password'
                ? 'Choose a stronger password (at least 6 characters).'
                : error.code === 'auth/requires-recent-login'
                    ? 'Please sign in again, then retry the password change.'
                    : 'Could not update password. Check your sign-in and try again.';
        if (passwordChangeStatus) passwordChangeStatus.textContent = message;
    } finally {
        passwordChangeForm.reset();
        passwordRequestPending=false;
        submitPasswordChange.disabled = false;
    }
});

// Firebase Preferences Logic
async function loadPreferences(user = auth.currentUser) {
    if (!notificationsToggle && !autoSaveToggle) return;
    if (!user?.uid) {
        if (notificationsToggle) notificationsToggle.checked = true;
        if (autoSaveToggle) autoSaveToggle.checked = true;
        return;
    }

    try {
        const snap = await getDoc(doc(db, 'settings', user.uid));
        if (auth.currentUser?.uid !== user.uid) return;
        if (snap.exists()) {
            const data = snap.data();
            if (notificationsToggle) notificationsToggle.checked = data.notifications !== false; // default true
            if (autoSaveToggle) autoSaveToggle.checked = data.autoSave !== false;
        } else {
            if (notificationsToggle) notificationsToggle.checked = true;
            if (autoSaveToggle) autoSaveToggle.checked = true;
        }
    } catch (e) {
        console.error("Error loading preferences:", e);
    }
}

async function savePreferences() {
    if (!saveSettingsBtn) return;

    const user = auth.currentUser;
    if (!user?.uid) {
        saveSettingsBtn.textContent = 'Sign in required';
        return;
    }
    
    const originalText = saveSettingsBtn.textContent;
    saveSettingsBtn.textContent = 'Saving...';
    saveSettingsBtn.disabled = true;

    try {
        await setDoc(doc(db, 'settings', user.uid), {
            notifications: notificationsToggle ? notificationsToggle.checked : true,
            autoSave: autoSaveToggle ? autoSaveToggle.checked : true,
            updatedAt: new Date().toISOString()
        }, { merge: true });

        saveSettingsBtn.textContent = 'Saved!';
        setTimeout(() => {
            saveSettingsBtn.textContent = originalText;
            saveSettingsBtn.disabled = false;
        }, 2000);
    } catch (e) {
        console.error("Error saving preferences:", e);
        saveSettingsBtn.textContent = 'Error';
        setTimeout(() => {
            saveSettingsBtn.textContent = originalText;
            saveSettingsBtn.disabled = false;
        }, 2000);
    }
}

saveSettingsBtn?.addEventListener('click', savePreferences);
