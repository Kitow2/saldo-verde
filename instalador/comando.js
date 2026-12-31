#!/usr/bin/env node
'use strict';
// Comando "saldo-verde" do pacote. Os dados ficam na pasta do usuário, para sobreviver a atualizações do pacote.
const os = require('os');
const path = require('path');
if (!process.env.DADOS_DIR) process.env.DADOS_DIR = path.join(os.homedir(), 'Saldo Verde', 'dados');
require('../sistema/servidor.js');
