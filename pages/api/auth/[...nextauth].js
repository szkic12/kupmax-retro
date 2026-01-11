import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export default NextAuth({
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        // Tutaj logika weryfikacji hasła
        const adminPassword = process.env.RADIO_ADMIN_PASSWORD;
        
        if (credentials.password === adminPassword) {
          // Dowolny obiekt zostanie zapisany w tokenie JWT
          // Zwracamy prosty obiekt użytkownika, aby oznaczyć sukces
          return { id: "1", name: "Admin" };
        } else {
          // Jeśli hasło jest nieprawidłowe, zwróć null
          return null;
        }
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET || 'super-secret-key-for-development',
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/admin/radio', // Użyj naszej strony logowania
    error: '/admin/radio', // Przekieruj błędy z powrotem do strony logowania
  },
});
