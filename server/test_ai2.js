import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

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
        console.log("Using API Key:", process.env.GROQ_API_KEY ? "EXISTS" : "MISSING");
        const res = await processChat("test-user", "Set alarm for next 2 min");
        console.log("Res:", res);
        fs.appendFileSync('error_out.txt', "Success: " + JSON.stringify(res) + "\n");
    } catch(e) {
    }
}

test();
