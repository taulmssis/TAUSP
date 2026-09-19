// Change password page. Server-side failures are shown through useApiError()
// (see i18n/apiError.js); only the client-side validation texts live here.
export default {
    ns: 'password',
    en: {
        title: 'Change Password',
        current: 'Current Password',
        new: 'New Password',
        confirm: 'Confirm New Password',
        update: 'Update Password',
        errTooShort: 'New password must be at least 8 characters long.',
        errComplexity: 'New password must contain at least one number and one special character.',
        errMismatch: 'New passwords do not match.',
        success: 'Password updated successfully!',
        updateFailed: 'Failed to update password.',
    },
    az: {
        title: 'Parolu dəyiş',
        current: 'Cari parol',
        new: 'Yeni parol',
        confirm: 'Yeni parolu təsdiq edin',
        update: 'Parolu yenilə',
        errTooShort: 'Yeni parol ən azı 8 simvoldan ibarət olmalıdır.',
        errComplexity: 'Yeni parol ən azı bir rəqəm və bir xüsusi simvol ehtiva etməlidir.',
        errMismatch: 'Yeni parollar uyğun gəlmir.',
        success: 'Parol uğurla yeniləndi!',
        updateFailed: 'Parolu yeniləmək alınmadı.',
    },
};
