const express = require('express');
const path = require('path');

const app = express();

app.use(express.static(__dirname + '/dist/movam'));

app.get('/*', (req,res,next) => {
    res.sendFile(path.join(__dirname + '/dist/movam/index.html'));
});


app.listen(process.env.PORT || 8080, () => {
    console.log(`App running on port ${process.env.PORT || 8080}.`);
  });