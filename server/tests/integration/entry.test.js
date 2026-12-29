const mongoose = require("mongoose");
const entryController = require("../../src/controllers/entry.controller");
const Entry = require("../../src/models/entry.model");
const Party = require("../../src/models/party.model");
 
jest.mock("../models/entry.model");
jest.mock("../models/party.model");