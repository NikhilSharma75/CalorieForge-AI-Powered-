// backend/utils/jsonParser.js

class SafeJSONParser {

  static extractJSON(text) {

    if (!text || typeof text !== 'string') {
      throw new Error(
        'Invalid input: text must be a non-empty string'
      );
    }

    let cleaned = text.trim();

    const codeBlockRegex =
      /```(?:json)?\s*([\s\S]*?)```/i;

    const match =
      cleaned.match(codeBlockRegex);

    if (match) {
      cleaned = match[1].trim();
    }

    const jsonStart =
      cleaned.indexOf('{');

    const arrayStart =
      cleaned.indexOf('[');

    let start = -1;

    if (
      jsonStart !== -1 &&
      arrayStart !== -1
    ) {
      start = Math.min(
        jsonStart,
        arrayStart
      );
    } else if (jsonStart !== -1) {
      start = jsonStart;
    } else if (arrayStart !== -1) {
      start = arrayStart;
    }

    if (start === -1) {
      throw new Error(
        'No JSON found in response'
      );
    }

    const stack = [];

    let end = -1;

    let inString = false;

    let escaped = false;

    for (
      let i = start;
      i < cleaned.length;
      i++
    ) {

      const ch = cleaned[i];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (ch === '\\') {
        escaped = true;
        continue;
      }

      if (ch === '"') {
        inString = !inString;
        continue;
      }

      if (inString) {
        continue;
      }

      if (
        ch === '{' ||
        ch === '['
      ) {
        stack.push(ch);
      }

      else if (ch === '}') {

        if (
          stack[stack.length - 1] === '{'
        ) {
          stack.pop();
        }

      }

      else if (ch === ']') {

        if (
          stack[stack.length - 1] === '['
        ) {
          stack.pop();
        }

      }

      if (
        stack.length === 0 &&
        i > start
      ) {
        end = i + 1;
        break;
      }

    }

    if (end === -1) {
      throw new Error(
        'JSON appears truncated'
      );
    }

    const jsonString =
      cleaned.substring(start, end);

    return this.parseWithRecovery(
      jsonString
    );
  }

  static parseWithRecovery(jsonString) {

    try {

      return JSON.parse(jsonString);

    } catch (firstError) {

      console.warn(
        'Initial JSON parse failed:',
        firstError.message
      );

      let recovered =
        jsonString.replace(
          /,(\s*[}\]])/g,
          '$1'
        );

      try {

        return JSON.parse(recovered);

      } catch (secondError) {

        recovered =
          recovered.replace(
            /([{,]\s*)([a-zA-Z0-9_]+)(\s*:)/g,
            '$1"$2"$3'
          );

        try {

          return JSON.parse(recovered);

        } catch (thirdError) {

          throw new Error(
            `Failed to parse JSON: ${thirdError.message}`
          );

        }

      }

    }

  }

  static validateDietPlan(data) {

    if (!data) {
      throw new Error(
        'Diet plan data missing'
      );
    }

    if (
      !data.weeklyPlan ||
      !Array.isArray(
        data.weeklyPlan
      )
    ) {
      throw new Error(
        'weeklyPlan must be an array'
      );
    }

    return true;
  }

}

module.exports =
  SafeJSONParser;