const { Schema, model } = require("mongoose");

const urlShortenerSchema = new Schema({
  shortURL: String,
  longURL: String,
});

const URL = model("URL", urlShortenerSchema);

module.exports = URL;