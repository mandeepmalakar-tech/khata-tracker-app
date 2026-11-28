const express = require("express");
const app = express();

app.get("/", (req, res) => {
    res.send("Hello from Home route.");
})

app.get("/profile/:name", (req, res) => {
    const {name} = req.params;
    res.send(`Hello from ${name}`);
})

module.exports = app;