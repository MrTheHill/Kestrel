const express = require("express");
require('dotenv').config();

const kestrel = express();
const port = process.env.PORT || 3000; //Listening port of kestrel server

kestrel.use(express.json());

kestrel.post("/api", (req, res) => {
  console.log(`--- received ${req.body.length} entries`);
  for (const log of req.body) console.log(`[${log.host}] ${log.unit}: ${log.message}`);
  res.sendStatus(200);
});

kestrel.listen(port, () => {
  console.log(`kestrel-server listening on port ${port}`);
});