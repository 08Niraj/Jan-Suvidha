import Complaint from '../models/Complaint.js';
import ComplaintStatusHistory from '../models/ComplaintStatusHistory.js';
import { CATEGORIES, CATEGORY_LABELS } from '../config/categories.js';

const ALLOWED_INTENTS = [
  'CREATE_COMPLAINT',
  'CHECK_STATUS',
  'SEARCH_COMPLAINT',
  'NAVIGATE',
  'PROVIDE_FEEDBACK',
  'GENERAL_QUESTION',
];

const ALLOWED_STATUSES = [
  'PENDING_VERIFICATION',
  'IN_PROCESS',
  'RESOLVED',
  'REJECTED',
];

const NAV_ROUTES = {
  dashboard: '/citizen/dashboard',
  home: '/citizen/dashboard',
  report: '/citizen/report',
  complaints: '/citizen/complaints',
  assistant: '/citizen/assistant',
};

function buildTemplateResponse(complaint, latestHistory) {
  const deptName = complaint.departmentId?.name || 'the concerned department';
  const explanation = latestHistory?.explanation?.trim();

  switch (complaint.status) {
    case 'PENDING_VERIFICATION':
      return `Your complaint ${complaint.complaintId} (${
        CATEGORY_LABELS[complaint.category] || complaint.category
      }) is waiting for verification by ${deptName}.`;
    case 'IN_PROCESS':
      return explanation
        ? `Your complaint ${complaint.complaintId} is currently in process with ${deptName}. Latest update: ${explanation}`
        : `Your complaint ${complaint.complaintId} is currently being processed by ${deptName}.`;
    case 'RESOLVED':
      return explanation
        ? `Your complaint ${complaint.complaintId} has been marked as resolved by ${deptName}. Update: ${explanation}`
        : `Your complaint ${complaint.complaintId} has been marked as resolved by ${deptName}.`;
    case 'REJECTED':
      return explanation
        ? `Your complaint ${complaint.complaintId} was rejected by ${deptName}. Reason: ${explanation}`
        : `Your complaint ${complaint.complaintId} was rejected by ${deptName}.`;
    default:
      return `Your complaint ${complaint.complaintId} currently has status ${complaint.status}.`;
  }
}

function fallbackIntentParse(message) {
  const lower = message.toLowerCase();
  const idMatch = message.match(/JS[-A-Z0-9]+/i);

  let category = null;
  if (/pothole|road|गड्ढ|सड़क|खड्ड|रस्ता/i.test(lower)) category = 'road_damage';
  else if (/garbage|trash|waste|कचरा|कचऱ्या/i.test(lower)) category = 'garbage_accumulation';
  else if (/drain|sewage|gutter|नाली|गटार/i.test(lower)) category = 'drainage_sewage';
  else if (/banner|poster|बैनर|पोस्टर/i.test(lower)) category = 'illegal_banners';
  else if (/water|leak|पानी|पाणी/i.test(lower)) category = 'water_leakage';
  else if (/light|streetlight|लाइट|दिवे/i.test(lower)) category = 'streetlight_damage';
  else if (/footpath|encroach|फ़ुटपाथ|फूटपाथ/i.test(lower)) category = 'footpath_encroachment';

  let intent = 'GENERAL_QUESTION';
  if (/report|new complaint|file a complaint|complaint about|दर्ज|नोंदवा/i.test(lower) && category) {
    intent = 'CREATE_COMPLAINT';
  } else if (/status|resolved|fixed|happening|update|स्थिति|स्थिती|झाले/i.test(lower) || idMatch) {
    intent = 'CHECK_STATUS';
  } else if (/show|list|find|search|my complaints|दिखाओ|दाखवा/i.test(lower)) {
    intent = 'SEARCH_COMPLAINT';
  } else if (/go to|open|navigate|dashboard|report page/i.test(lower)) {
    intent = 'NAVIGATE';
  } else if (/feedback|thank|happy|unsatisfied|bad|good/i.test(lower)) {
    intent = 'PROVIDE_FEEDBACK';
  }

  return {
    intent,
    category,
    complaintId: idMatch ? idMatch[0].toUpperCase() : null,
    targetPage: lower.includes('report')
      ? 'report'
      : lower.includes('complaint')
      ? 'complaints'
      : lower.includes('dashboard') || lower.includes('home')
      ? 'dashboard'
      : null,
    statusFilter: null,
    feedbackText: intent === 'PROVIDE_FEEDBACK' ? message : null,
    clarificationNeeded: null,
  };
}

async function extractIntentWithAI(message) {
  const apiKey = process.env.VISION_API_KEY;
  const apiUrl = (
    process.env.VISION_API_URL || 'https://api.groq.com/openai/v1'
  ).replace(/\/+$/, '');
  const model = process.env.VISION_MODEL || 'qwen/qwen3.8-27b';

  if (!apiKey) {
    return fallbackIntentParse(message);
  }

  const prompt = `You are the intent parser for JanSuno, an Indian civic complaint app.
The user may speak or type in English, Hindi, Marathi, or other Indian languages.
Extract structured JSON with these exact keys:
{
  "intent": "ONE OF: CREATE_COMPLAINT | CHECK_STATUS | SEARCH_COMPLAINT | NAVIGATE | PROVIDE_FEEDBACK | GENERAL_QUESTION",
  "category": "ONE OF [${CATEGORIES.join(', ')}] or null",
  "complaintId": "Complaint ID like JS-261129-XXXX if mentioned, else null",
  "targetPage": "ONE OF [dashboard, report, complaints, assistant] if NAVIGATE or CREATE_COMPLAINT, else null",
  "statusFilter": "ONE OF [PENDING_VERIFICATION, IN_PROCESS, RESOLVED, REJECTED] if searching by status, else null",
  "feedbackText": "Extracted feedback text if PROVIDE_FEEDBACK, else null",
  "clarificationNeeded": "Short clarification question ONLY if the message is completely ambiguous/unclear, else null"
}

User message: "${message}"`;

  try {
    const isGemini = apiUrl.includes('generativelanguage.googleapis.com');
    const endpoint = isGemini
      ? `${apiUrl}/models/${model}:generateContent?key=${apiKey}`
      : `${apiUrl}/chat/completions`;

    const headers = isGemini
      ? { 'Content-Type': 'application/json' }
      : {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        };

    const body = isGemini
      ? JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        })
      : JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        });

    const response = await fetch(endpoint, { method: 'POST', headers, body });
    if (!response.ok) return fallbackIntentParse(message);

    const data = await response.json();
    const raw = isGemini
      ? data?.candidates?.[0]?.content?.parts?.[0]?.text
      : data?.choices?.[0]?.message?.content;

    if (!raw) return fallbackIntentParse(message);
    const parsed = JSON.parse(raw);

    return {
      intent: ALLOWED_INTENTS.includes(parsed.intent)
        ? parsed.intent
        : 'GENERAL_QUESTION',
      category: CATEGORIES.includes(parsed.category) ? parsed.category : null,
      complaintId:
        typeof parsed.complaintId === 'string' && parsed.complaintId.trim()
          ? parsed.complaintId.trim().toUpperCase()
          : null,
      targetPage:
        typeof parsed.targetPage === 'string'
          ? parsed.targetPage.toLowerCase()
          : null,
      statusFilter: ALLOWED_STATUSES.includes(parsed.statusFilter)
        ? parsed.statusFilter
        : null,
      feedbackText:
        typeof parsed.feedbackText === 'string' ? parsed.feedbackText.trim() : null,
      clarificationNeeded:
        typeof parsed.clarificationNeeded === 'string' &&
        parsed.clarificationNeeded.trim()
          ? parsed.clarificationNeeded.trim()
          : null,
    };
  } catch {
    return fallbackIntentParse(message);
  }
}

function findMatchingComplaints(complaints, { complaintId, category, statusFilter }) {
  let matches = complaints;
  if (complaintId) {
    matches = matches.filter(
      (c) => c.complaintId.toUpperCase() === complaintId.toUpperCase()
    );
  }
  if (category) {
    matches = matches.filter((c) => c.category === category);
  }
  if (statusFilter) {
    matches = matches.filter((c) => c.status === statusFilter);
  }
  return matches;
}

/**
 * Process a citizen's voice or text message using AI intent extraction
 * and strict user-scoped MongoDB queries (citizenId === verified JWT userId).
 */
export async function getStatusResponse(message, userId) {
  const parsedIntent = await extractIntentWithAI(message);

  // Always fetch ONLY complaints belonging to the authenticated userId from JWT
  const userComplaints = await Complaint.find({ citizenId: userId })
    .sort({ createdAt: -1 })
    .populate('departmentId', 'name');

  // 1. Handle unclear requests
  if (parsedIntent.clarificationNeeded) {
    return {
      response: parsedIntent.clarificationNeeded,
      parsedIntent,
      action: null,
      complaint: null,
      complaints: [],
    };
  }

  // 2. Handle CREATE_COMPLAINT
  if (parsedIntent.intent === 'CREATE_COMPLAINT') {
    const catLabel = parsedIntent.category
      ? CATEGORY_LABELS[parsedIntent.category]
      : null;
    return {
      response: catLabel
        ? `Opening the complaint form for "${catLabel}". You can capture a photo and confirm your location.`
        : 'Opening the complaint form so you can report the issue.',
      parsedIntent,
      action: {
        type: 'NAVIGATE',
        path: '/citizen/report',
        prefill: {
          category: parsedIntent.category,
          description: message,
        },
      },
      complaint: null,
      complaints: [],
    };
  }

  // 3. Handle NAVIGATE
  if (parsedIntent.intent === 'NAVIGATE') {
    const path = NAV_ROUTES[parsedIntent.targetPage];
    if (!path) {
      return {
        response:
          'Which page would you like to open? You can say Home, Report an Issue, or My Complaints.',
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }
    return {
      response: `Opening ${parsedIntent.targetPage} for you.`,
      parsedIntent,
      action: { type: 'NAVIGATE', path },
      complaint: null,
      complaints: [],
    };
  }

  // 4. Handle SEARCH_COMPLAINT (strictly scoped to userComplaints)
  if (parsedIntent.intent === 'SEARCH_COMPLAINT') {
    if (userComplaints.length === 0) {
      return {
        response:
          "You don't have any complaints yet. Would you like to report an issue?",
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const matches = findMatchingComplaints(userComplaints, parsedIntent);
    if (matches.length === 0) {
      return {
        response:
          'No matching complaints were found under your account.',
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const summary = matches
      .slice(0, 5)
      .map(
        (c) =>
          `${c.complaintId} (${CATEGORY_LABELS[c.category] || c.category} — ${c.status})`
      )
      .join(', ');

    return {
      response: `Found ${matches.length} complaint(s) under your account: ${summary}.`,
      parsedIntent,
      action: null,
      complaint: matches.length === 1 ? matches[0] : null,
      complaints: matches.slice(0, 5),
    };
  }

  // 5. Handle PROVIDE_FEEDBACK (strictly scoped to userComplaints)
  if (parsedIntent.intent === 'PROVIDE_FEEDBACK') {
    if (userComplaints.length === 0) {
      return {
        response: "You don't have any complaints to leave feedback on yet.",
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const matches = findMatchingComplaints(userComplaints, parsedIntent);
    const target =
      matches.length === 1
        ? matches[0]
        : userComplaints.length === 1
        ? userComplaints[0]
        : null;

    if (!target) {
      const list = userComplaints
        .slice(0, 5)
        .map((c) => `${c.complaintId} (${CATEGORY_LABELS[c.category] || c.category})`)
        .join(', ');
      return {
        response: `Which complaint is your feedback for? Please mention the ID: ${list}.`,
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    // Double-check ownership before writing feedback
    if (target.citizenId.toString() !== userId.toString()) {
      return {
        response: 'You are not authorized to add feedback to this complaint.',
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const feedbackNote = parsedIntent.feedbackText || message;
    await ComplaintStatusHistory.create({
      complaintId: target._id,
      previousStatus: target.status,
      newStatus: target.status,
      explanation: `Citizen feedback: ${feedbackNote}`,
      updatedBy: userId,
    });

    return {
      response: `Thank you! Your feedback has been recorded on complaint ${target.complaintId}.`,
      parsedIntent,
      action: null,
      complaint: target,
      complaints: [],
    };
  }

  // 6. Handle CHECK_STATUS (and GENERAL_QUESTION fallback if they have complaints)
  if (parsedIntent.intent === 'CHECK_STATUS') {
    if (userComplaints.length === 0) {
      return {
        response:
          "You don't have any complaints yet. Would you like to report an issue?",
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const matches = findMatchingComplaints(userComplaints, parsedIntent);

    if (parsedIntent.complaintId && matches.length === 0) {
      const list = userComplaints
        .slice(0, 5)
        .map((c) => `${c.complaintId} (${CATEGORY_LABELS[c.category] || c.category})`)
        .join(', ');
      return {
        response: `I could not find complaint ${parsedIntent.complaintId} under your account. Your complaints are: ${list}.`,
        parsedIntent,
        action: null,
        complaint: null,
        complaints: [],
      };
    }

    const candidates = matches.length > 0 ? matches : userComplaints;

    if (candidates.length > 1 && !parsedIntent.complaintId) {
      const list = candidates
        .slice(0, 5)
        .map((c) => `${c.complaintId} (${CATEGORY_LABELS[c.category] || c.category})`)
        .join(', ');
      return {
        response: `You have ${candidates.length} matching complaints. Which one do you mean? ${list}`,
        parsedIntent,
        action: null,
        complaint: null,
        complaints: candidates.slice(0, 5),
      };
    }

    const targetComplaint = candidates[0];
    const latestHistory = await ComplaintStatusHistory.findOne({
      complaintId: targetComplaint._id,
    }).sort({ createdAt: -1 });

    return {
      response: buildTemplateResponse(targetComplaint, latestHistory),
      parsedIntent,
      action: null,
      complaint: targetComplaint,
      complaints: [targetComplaint],
    };
  }

  // 7. GENERAL_QUESTION
  return {
    response:
      'I can help you check your complaint status, search your complaints, open the report form, or record feedback. What would you like to do?',
    parsedIntent,
    action: null,
    complaint: null,
    complaints: [],
  };
}
