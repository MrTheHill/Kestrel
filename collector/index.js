const axios = require('axios');
const os = require("os")
require('dotenv').config();

const url = process.env.URL || 'http://localhost:3000/api';    //URL of kestrel server
const token = process.env.TOKEN || null;
const hostname = os.hostname();

function payloadBuilder(msg) {
  const payload = {
    hostname: hostname,
    message: msg,
    timestamp: new Date().toISOString(),
  };

  return payload
}

axios.post(url, payloadBuilder("Hello from collector"))
  .then(response => {
    console.log('Response from kestrel server:', response.data);
  })
  .catch(error => {
    console.error('Error sending request to kestrel server:', error);
  });