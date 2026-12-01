export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,

  trustedOrigins: [
    "http://localhost:3000",
    "https://ps-restaurant.vercel.app",
  ],

  // Keep your existing configuration:
  // database
  // emailAndPassword
  // plugins
});