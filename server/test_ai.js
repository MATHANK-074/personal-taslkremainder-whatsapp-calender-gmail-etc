import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
const originalError = console.error;
console.error = function(...args) {
    fs.appendFileSync('error_out.txt', args.map(a => (a && a.stack) ? a.stack : String(a)).join(' ') + '\n');
    originalError.apply(console, args);
}

import { processChat } from './services/aiService.js';

async function test() {
    fs.writeFileSync('error_out.txt', '');
    try {
        await processChat("test-user-id", "hi");
    } catch(e) {
    }
}

test();
