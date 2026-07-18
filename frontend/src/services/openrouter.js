/**
 * Service to interact with the OpenRouter API.
 */

/**
 * Analyzes a script or transcript and returns a timed scene list with B-roll search queries.
 * @param {string} apiKey - OpenRouter API key.
 * @param {string} text - The input script, transcript, or prompt.
 * @param {string} model - The model ID to use (e.g., 'google/gemini-2.5-flash').
 * @param {boolean} isTranscript - Whether the input is a transcript.
 * @param {number} totalDuration - Estimated or actual total duration in seconds.
 * @returns {Promise<Array>} List of storyboard scenes.
 */
export async function analyzeScript(apiKey, text, model = 'google/gemini-2.5-flash', isTranscript = false, totalDuration = 60) {
  if (!apiKey) {
    throw new Error('OpenRouter API key is required.');
  }

  const systemPrompt = `You are a professional video producer, editor, and director.
Your job is to analyze the user's input text (which could be a raw script, a transcript, or a prompt) and segment it into a sequenced storyboard of scenes.
For each scene, you must suggest highly visual and descriptive search queries for fetching stock footage (B-roll).

You MUST output your response as a valid JSON object containing a "scenes" array. Do not include any explanation, markdown code blocks, or extra text outside the JSON. The JSON must parse correctly.

Structure:
{
  "scenes": [
    {
      "scene_number": (number) sequential index starting from 1,
      "start_time": (number) start timestamp of the scene in seconds,
      "end_time": (number) end timestamp of the scene in seconds,
      "text": (string) the exact sentence or portion of the script/transcript associated with this scene. Escape any double quotes (e.g., use \\") and represent newlines as \\n.
      "search_query": (string) a highly specific search query for stock video/image sites consisting of 2 to 4 descriptive visual keywords describing concrete settings, actions, or subjects (e.g., "man running on track", "developer coding computer", "dark gaming room glow"). Avoid abstract terms, generic words, or punctuation.
      "description": (string) brief description. Escape any double quotes.
    }
  ]
}

Rules for timing:
1. The total duration of the script should be roughly ${totalDuration} seconds (unless the transcript already contains explicit timestamps, in which case use those).
2. Distribute the scenes logically, ensuring each B-roll clip lasts between 3 to 7 seconds. Do not make clips too short (under 2 seconds) or too long (over 10 seconds).
3. The "start_time" of scene 1 must be 0.0. The "end_time" of the last scene should be approximately ${totalDuration}.
4. The timeline must be continuous (i.e., scene N's "end_time" should equal scene N+1's "start_time").

Input Text to Analyze:
"""
${text}
"""`;

  try {
    const token = localStorage.getItem('token') || '';
    const response = await fetch('/api-openrouter/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-Session-Token': token
      },
      body: JSON.stringify({
        model: model,
        response_format: { type: "json_object" }, // Enforce JSON mode
        messages: [
          { role: 'user', content: systemPrompt }
        ],
        temperature: 0.2,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || `API returned status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content.trim();
    
    const parsedData = sanitizeAndParseJSON(content);
    const scenes = Array.isArray(parsedData) ? parsedData : (parsedData.scenes || []);
    
    if (!Array.isArray(scenes)) {
      throw new Error('Model did not return a valid list of scenes');
    }

    return scenes;
  } catch (error) {
    console.error('Error analyzing script via OpenRouter:', error);
    throw error;
  }
}

/**
 * Sanitizes and repairs unescaped quotes, control characters, and newlines
 * inside raw LLM JSON outputs before parsing.
 */
function sanitizeAndParseJSON(rawString) {
  // 1. Locate outer boundaries of JSON object or array
  const firstBrace = rawString.indexOf('{');
  const firstBracket = rawString.indexOf('[');
  let startIdx = -1;
  let endChar = '';

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
    endChar = '}';
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
    endChar = ']';
  }

  if (startIdx === -1) {
    throw new Error("Could not find any JSON object or array structure in the response.");
  }

  const endIdx = rawString.lastIndexOf(endChar);
  if (endIdx === -1) {
    throw new Error(`Found opening '${startIdx}' but no matching closing '${endChar}'`);
  }

  let jsonSubstring = rawString.substring(startIdx, endIdx + 1);

  // 2. Normalize and repair invalid backslashes (not followed by JSON escape chars)
  jsonSubstring = jsonSubstring.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\');

  // 3. Fix unescaped raw newlines/tabs inside string values
  let processed = "";
  let inString = false;
  let escapeActive = false;

  for (let i = 0; i < jsonSubstring.length; i++) {
    const char = jsonSubstring[i];
    
    if (escapeActive) {
      processed += char;
      escapeActive = false;
      continue;
    }

    if (char === '\\') {
      processed += char;
      escapeActive = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      processed += char;
      continue;
    }

    if (inString) {
      if (char === '\n') {
        processed += '\\n';
      } else if (char === '\r') {
        processed += '\\r';
      } else if (char === '\t') {
        processed += '\\t';
      } else {
        processed += char;
      }
    } else {
      processed += char;
    }
  }

  // 4. Try parsing, fall back to aggressive nested quotes escape if it fails
  try {
    return JSON.parse(processed);
  } catch (error) {
    console.warn("First-pass parsing failed. Attempting aggressive string-value quotes escaping...", error);
    return attemptAggressiveParsing(processed);
  }
}

/**
 * Escapes double quotes that appear inside string values by evaluating their context
 * relative to structural JSON symbols (colons, commas, braces, brackets).
 */
function attemptAggressiveParsing(str) {
  let repaired = "";
  let inString = false;
  
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    
    if (char === '"') {
      const prevStr = str.substring(Math.max(0, i - 10), i).trim();
      const nextStr = str.substring(i + 1, Math.min(str.length, i + 10)).trim();
      
      const isLeadingKeyQuote = nextStr.match(/^[a-zA-Z0-9_]+"\s*:/);
      const isTrailingKeyQuote = prevStr.match(/:$/) || prevStr.match(/^[a-zA-Z0-9_]+$/);
      const isValueQuote = prevStr.match(/:$/) || nextStr.match(/^,/) || nextStr.match(/^\}/) || nextStr.match(/^\]/);
      
      const isStructural = isLeadingKeyQuote || isTrailingKeyQuote || isValueQuote || 
                          prevStr.endsWith('[') || prevStr.endsWith('{') || prevStr.endsWith(',') ||
                          nextStr.startsWith(':') || nextStr.startsWith(',') || nextStr.startsWith('}') || nextStr.startsWith(']');

      if (!isStructural && inString) {
        repaired += '\\"'; // escape nested quote
      } else {
        inString = !inString;
        repaired += char;
      }
    } else {
      repaired += char;
    }
  }
  
  return JSON.parse(repaired);
}
