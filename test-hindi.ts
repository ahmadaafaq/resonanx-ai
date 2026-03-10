
import { transliterateHindi, hasHindi } from "./src/lib/hindi-utils";

function test() {
    const tests = [
        "नमस्ते",
        "सुप्रभात",
        "क्या हाल है?",
        "मैं ठीक हूँ",
        "एक समय की बात है"
    ];

    console.log("Testing Transliteration:");
    for (const t of tests) {
        if (hasHindi(t)) {
            console.log(`${t} -> ${transliterateHindi(t)}`);
        } else {
            console.log(`No Hindi in: ${t}`);
        }
    }
}

test();
