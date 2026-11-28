const ngrok = require("@ngrok/ngrok");
const dotenv = require("dotenv");
dotenv.config();
async function startTunnel() {
  const listener = await ngrok.forward({
    addr: 5000,
    authtoken: process.env.NGROK_AUTH_TOKEN,
  });

  console.log("Ngrok URL:", listener.url());
}

startTunnel();