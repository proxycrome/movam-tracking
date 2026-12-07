const dotenv = require('dotenv');
const webpack = require('webpack');
const fs = require('fs');

// Determine the environment mode (production or development)
const envFilePath = process.env.NODE_ENV === 'production' ? '.env.production' : '.env.development';

// Load the environment variables from the appropriate .env file
const envFile = dotenv.parse(fs.readFileSync(envFilePath));

module.exports = {
  plugins: [
    new webpack.DefinePlugin({
      'process.env': JSON.stringify(envFile),
    }),
  ],
};
