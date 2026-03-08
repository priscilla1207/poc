import bcrypt from 'bcrypt';

describe('Password Hashing', () => {
    it('should hash a password and ensure it can be compared', async () => {
        const rawPassword = 'SuperSecretPassword123!';
        const salt = await bcrypt.genSalt(12);
        const hash = await bcrypt.hash(rawPassword, salt);

        expect(hash).not.toBe(rawPassword);

        const isMatch = await bcrypt.compare(rawPassword, hash);
        expect(isMatch).toBeTruthy();

        const isMismatch = await bcrypt.compare('WrongPassword!', hash);
        expect(isMismatch).toBeFalsy();
    });
});
