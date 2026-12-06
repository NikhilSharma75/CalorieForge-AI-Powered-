////////
const User = require('../models/User');
const SavedPlan = require('../models/SavedPlan');

const { callAI } = require('../services/aiClient');

// ─────────────────────────────────────────────────────────────────────────────
// extractJSON — strips markdown fences, isolates outermost { … },
// repairs common truncation issues, balances braces/brackets.
// Throws a descriptive error if nothing valid can be recovered.
// ─────────────────────────────────────────────────────────────────────────────
const extractJSON = (raw) => {
  if (!raw || typeof raw !== 'string') {
    throw new Error('AI returned an empty response.');
  }

  // 1. Strip markdown code fences
  let text = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim();

  // 2. Isolate outermost { … }
  const start = text.indexOf('{');
  const end   = text.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('AI response did not contain a JSON object.');
  }

  text = text.slice(start, end + 1);

  // 3. Fix unquoted keys  →  { key: … }  →  { "key": … }
  text = text.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)/g, '$1"$2"$3');

  // 4. Remove trailing commas before } or ]
  text = text.replace(/,\s*([}\]])/g, '$1');

  // 5. Close truncated string at end-of-input  e.g.  "Keep your back strai
  text = text.replace(/"([^"\n]*?)$/, '"$1"');

  // 6. Remove dangling last array element  e.g.  ["foo", "bar", "baz
  text = text.replace(/,\s*"[^"\]]*$/, '');

  // 7. Balance braces / brackets
  const count = (ch) => (text.match(new RegExp('\\' + ch, 'g')) || []).length;
  const missingBraces   = count('{') - count('}');
  const missingBrackets = count('[') - count(']');

  if (missingBraces   > 0) text += '}'.repeat(missingBraces);
  if (missingBrackets > 0) text += ']'.repeat(missingBrackets);

  return text;
};

// ─────────────────────────────────────────────────────────────────────────────
// validateAndNormalizePlan — enforces required shape on parsed AI JSON.
// Throws a descriptive error on any missing or malformed field.
// ─────────────────────────────────────────────────────────────────────────────
const validateAndNormalizePlan = (parsed, params) => {
  const { fitnessLevel, goal, equipment, workoutDays, workoutDuration, duration } = params;

  // ── summary ──────────────────────────────────────────────────────────────
  if (!parsed.summary || typeof parsed.summary !== 'object') {
    throw new Error('Missing "summary" object.');
  }

  const summary = {
    duration:                    parsed.summary.duration                    ?? duration,
    workoutDaysPerWeek:          parsed.summary.workoutDaysPerWeek          ?? workoutDays,
    workoutDuration:             parsed.summary.workoutDuration             ?? workoutDuration,
    estimatedCaloriesPerSession: parsed.summary.estimatedCaloriesPerSession ?? 350,
    difficulty:                  parsed.summary.difficulty                  ?? fitnessLevel,
    goal:                        parsed.summary.goal                        ?? goal,
    equipment:                   parsed.summary.equipment                   ?? equipment,
  };

  // ── weeklySchedule ────────────────────────────────────────────────────────
  if (!Array.isArray(parsed.weeklySchedule) || parsed.weeklySchedule.length === 0) {
    throw new Error('Missing or empty "weeklySchedule" array.');
  }

  const weeklySchedule = parsed.weeklySchedule.map((week, wi) => {
    if (!Array.isArray(week.days) || week.days.length === 0) {
      throw new Error(`Week ${wi + 1} has no workout days.`);
    }

    const days = week.days.map((day, di) => {
      if (!day.day) {
        throw new Error(`Day ${di + 1} in week ${wi + 1} is missing a "day" name.`);
      }
      if (!Array.isArray(day.exercises) || day.exercises.length === 0) {
        throw new Error(`"${day.day}" has no exercises.`);
      }

      const exercises = day.exercises.map((ex, ei) => {
        if (!ex.name) {
          throw new Error(`Exercise ${ei + 1} on "${day.day}" is missing a name.`);
        }
        return {
          name:  String(ex.name),
          sets:  ex.sets  ?? 3,
          reps:  String(ex.reps  ?? '10'),
          rest:  String(ex.rest  ?? '60s'),
          notes: String(ex.notes ?? ''),
        };
      });

      return {
        day:       String(day.day),
        focus:     String(day.focus ?? 'General'),
        warmup:    Array.isArray(day.warmup)   ? day.warmup   : [],
        exercises,
        cooldown:  Array.isArray(day.cooldown) ? day.cooldown : [],
        totalTime: day.totalTime ?? workoutDuration,
      };
    });

    return { week: week.week ?? wi + 1, days };
  });

  // ── tips ──────────────────────────────────────────────────────────────────
  if (!Array.isArray(parsed.tips) || parsed.tips.length === 0) {
    throw new Error('Missing "tips" array.');
  }

  // ── warmupRoutine ─────────────────────────────────────────────────────────
  if (
    !parsed.warmupRoutine ||
    typeof parsed.warmupRoutine !== 'object' ||
    !Array.isArray(parsed.warmupRoutine.exercises) ||
    parsed.warmupRoutine.exercises.length === 0
  ) {
    throw new Error('Missing or empty "warmupRoutine".');
  }

  // ── cooldownRoutine ───────────────────────────────────────────────────────
  if (
    !parsed.cooldownRoutine ||
    typeof parsed.cooldownRoutine !== 'object' ||
    !Array.isArray(parsed.cooldownRoutine.exercises) ||
    parsed.cooldownRoutine.exercises.length === 0
  ) {
    throw new Error('Missing or empty "cooldownRoutine".');
  }

  return {
    summary,
    weeklySchedule,
    tips:             parsed.tips,
    warmupRoutine:    parsed.warmupRoutine,
    cooldownRoutine:  parsed.cooldownRoutine,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// buildPrompt — constructs the system + user prompts from user params
// ─────────────────────────────────────────────────────────────────────────────
const buildPrompts = (params) => {
  const {
    duration, workoutDays, workoutDuration,
    fitnessLevel, goal, equipment,
    focusArea, injuries, preferredWorkoutType,
    priorityMuscles, surgeryRecovery,
  } = params;

  const equipmentMap = {
    full:  'Full Commercial Gym (barbells, dumbbells, cables, leg press, lat pulldown, all machines)',
    home:  'Home Gym (dumbbells, resistance bands, pull-up bar, bench)',
    basic: 'Basic Equipment (dumbbells, resistance bands)',
    none:  'No Equipment (bodyweight only)',
  };

  const injuryText = surgeryRecovery
    ? 'SURGERY RECOVERY — use very light resistance only, prioritise range of motion and mobility.'
    : injuries
      ? `Injury/restriction: "${injuries}" — avoid exercises that aggravate this condition and suggest safe alternatives.`
      : '';

  const priorityText = priorityMuscles
    ? `Priority muscles: ${priorityMuscles} — assign them extra sets and exercises.`
    : '';

  const calories = goal === 'fat-loss' ? 420 : goal === 'endurance' ? 380 : 350;

  const systemPrompt =
    'You are a certified personal trainer API endpoint. ' +
    'Your sole output is a single valid JSON object. ' +
    'Never include markdown, code fences, prose, or any text outside the JSON. ' +
    'Your response MUST start with { and end with }.';

  const userPrompt = `Create a complete ${duration}-day workout plan for the following user.

USER PROFILE
- Fitness level  : ${fitnessLevel}
- Primary goal   : ${goal}
- Equipment      : ${equipmentMap[equipment] ?? equipmentMap.basic}
- Days per week  : ${workoutDays}
- Session length : ${workoutDuration} minutes
- Focus area     : ${focusArea}
- Workout style  : ${preferredWorkoutType}
${priorityText ? '- ' + priorityText : ''}
${injuryText   ? '- ' + injuryText   : ''}

RULES
1. Output ONLY a valid JSON object — no markdown, no explanation.
2. Include exactly ${workoutDays} workout days in week 1.
3. Each day must have 5–6 exercises appropriate for the user's level and equipment.
4. Every exercise object must contain all five keys: name, sets, reps, rest, notes.
5. Keep all string values concise — no embedded newlines.

OUTPUT THIS EXACT STRUCTURE (replace placeholder values):
{
  "summary": {
    "duration": ${duration},
    "workoutDaysPerWeek": ${workoutDays},
    "workoutDuration": ${workoutDuration},
    "estimatedCaloriesPerSession": ${calories},
    "difficulty": "${fitnessLevel}",
    "goal": "${goal}",
    "equipment": "${equipment}"
  },
  "weeklySchedule": [
    {
      "week": 1,
      "days": [
        {
          "day": "Monday",
          "focus": "Chest + Triceps",
          "warmup": ["Arm circles 30s", "Band pull-aparts x15", "Light cardio 2 min"],
          "exercises": [
            {"name": "Bench Press",              "sets": 4, "reps": "8-10",  "rest": "90s", "notes": "Retract scapula, controlled descent"},
            {"name": "Incline Dumbbell Press",   "sets": 3, "reps": "10-12", "rest": "75s", "notes": "Full stretch at bottom"},
            {"name": "Cable Fly",                "sets": 3, "reps": "12-15", "rest": "60s", "notes": "Squeeze chest at peak"},
            {"name": "Tricep Pushdown",          "sets": 3, "reps": "12",    "rest": "60s", "notes": "Keep elbows fixed"},
            {"name": "Overhead Tricep Extension","sets": 3, "reps": "12-15", "rest": "60s", "notes": "Control the eccentric"}
          ],
          "cooldown": ["Chest doorframe stretch 30s", "Tricep overhead stretch 20s each", "Shoulder cross-body stretch 20s each"],
          "totalTime": ${workoutDuration}
        }
      ]
    }
  ],
  "tips": [
    "Progressive overload tip specific to ${goal}",
    "Nutrition tip for ${goal}",
    "Recovery tip relevant to ${workoutDays} days/week training",
    "Form tip for ${fitnessLevel} level",
    "Consistency tip"
  ],
  "warmupRoutine": {
    "duration": "5-7 minutes",
    "exercises": [
      "Jumping jacks 60s",
      "Arm circles 30s forward, 30s backward",
      "Hip circles 30s each direction",
      "Leg swings 10 each leg",
      "Light jogging in place 60s"
    ]
  },
  "cooldownRoutine": {
    "duration": "5-7 minutes",
    "exercises": [
      "Hamstring stretch 30s each leg",
      "Quad stretch 30s each leg",
      "Child's pose 60s",
      "Chest opener stretch 30s",
      "Seated spinal twist 30s each side"
    ]
  }
}

Now generate all ${workoutDays} days (not just Monday). Output ONLY the JSON.`;

  return { systemPrompt, userPrompt };
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ai/workout/generate  —  Generate personalized workout plan
// Access: Private
// ─────────────────────────────────────────────────────────────────────────────
const generateWorkoutPlan = async (req, res) => {
  try {
    const userId = req.user.id;

    // ── 1. Parse & validate request params ───────────────────────────────
    const params = {
      duration:             parseInt(req.body.duration)        || 28,
      workoutDays:          parseInt(req.body.workoutDays)     || 4,
      workoutDuration:      parseInt(req.body.workoutDuration) || 45,
      fitnessLevel:         req.body.fitnessLevel              || 'intermediate',
      goal:                 req.body.goal                      || 'fat-loss',
      equipment:            req.body.equipment                 || 'basic',
      focusArea:            req.body.focusArea                 || 'full-body',
      injuries:             req.body.injuries                  || '',
      preferredWorkoutType: req.body.preferredWorkoutType      || 'mixed',
      priorityMuscles:      req.body.priorityMuscles           || '',
      surgeryRecovery:      Boolean(req.body.surgeryRecovery),
    };

    if (params.workoutDays < 1 || params.workoutDays > 7) {
      return res.status(400).json({ success: false, message: 'workoutDays must be between 1 and 7.' });
    }
    if (params.workoutDuration < 15 || params.workoutDuration > 180) {
      return res.status(400).json({ success: false, message: 'workoutDuration must be between 15 and 180 minutes.' });
    }

    // ── 2. Verify user ────────────────────────────────────────────────────
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // ── 3. Build prompts ──────────────────────────────────────────────────
    const { systemPrompt, userPrompt } = buildPrompts(params);

    // ── 4. Call AI (auto-failover across providers) ───────────────────────
    let aiText, providerUsed;
    try {
      const result = await callAI(systemPrompt, userPrompt, { json: true, maxTokens: 8192, timeout: 90000, label: 'AI Workout' });
      aiText       = result.text;
      providerUsed = result.provider;
    } catch (aiErr) {
      console.error('[AI] All providers failed:', aiErr.message);
      return res.status(502).json({
        success: false,
        message: 'All AI providers are currently unavailable. Please try again in a few minutes.',
        detail:  process.env.NODE_ENV === 'production' ? undefined : aiErr.message,
      });
    }

    // ── 5. Extract JSON string ────────────────────────────────────────────
    let jsonString;
    try {
      jsonString = extractJSON(aiText);
    } catch (extractErr) {
      console.error(`[${providerUsed}] JSON extraction failed:`, extractErr.message);
      console.error(`[${providerUsed}] Raw response (first 800 chars):`, aiText.slice(0, 800));
      return res.status(422).json({
        success: false,
        message: 'AI response could not be interpreted as JSON. Please try again.',
        detail:  process.env.NODE_ENV === 'production' ? undefined : extractErr.message,
      });
    }

    // ── 6. Parse JSON ─────────────────────────────────────────────────────
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (parseErr) {
      console.error(`[${providerUsed}] JSON.parse failed:`, parseErr.message);
      console.error(`[${providerUsed}] Cleaned JSON (first 800 chars):`, jsonString.slice(0, 800));
      return res.status(422).json({
        success: false,
        message: 'AI returned malformed JSON that could not be repaired. Please try again.',
        detail:  process.env.NODE_ENV === 'production' ? undefined : parseErr.message,
      });
    }

    // ── 7. Validate & normalise ───────────────────────────────────────────
    let workoutPlan;
    try {
      workoutPlan = validateAndNormalizePlan(parsed, params);
    } catch (validErr) {
      console.error(`[${providerUsed}] Plan validation failed:`, validErr.message);
      return res.status(422).json({
        success: false,
        message: `AI generated an incomplete plan (${validErr.message}). Please try again.`,
      });
    }

    // ── 8. Attach metadata & return ───────────────────────────────────────
    workoutPlan.generatedAt   = new Date();
    workoutPlan.userId        = userId;
    workoutPlan.generatedWith = providerUsed;

    return res.status(200).json({ success: true, data: workoutPlan });

  } catch (err) {
    console.error('[generateWorkoutPlan] Unexpected error:', err);
    return res.status(500).json({
      success: false,
      message: 'An unexpected server error occurred. Please try again.',
      detail:  process.env.NODE_ENV === 'production' ? undefined : err.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ai/workout/save  —  Save a generated workout plan
// Access: Private
// ─────────────────────────────────────────────────────────────────────────────
const saveWorkoutPlan = async (req, res) => {
  try {
    const { plan, title, notes } = req.body;
    const userId = req.user.id;

    if (!plan || typeof plan !== 'object') {
      return res.status(400).json({ success: false, message: 'No valid plan data provided.' });
    }

    const savedPlan = new SavedPlan({
      userId,
      type:       'workout',
      title:      title || `Workout Plan — ${new Date().toLocaleDateString()}`,
      planData:   plan,
      notes:      notes || '',
      isFavorite: false,
    });

    await savedPlan.save();

    return res.status(201).json({
      success: true,
      message: 'Workout plan saved successfully.',
      data:    savedPlan,
    });
  } catch (err) {
    console.error('[saveWorkoutPlan] Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to save workout plan.',
      detail:  process.env.NODE_ENV === 'production' ? undefined : err.message,
    });
  }
};

module.exports = { generateWorkoutPlan, saveWorkoutPlan };