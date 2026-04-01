const LOCAL_STORAGE_KEY = "eum-survey-responses";
const LOCAL_DRAFT_KEY = "eum-survey-draft";

const form = document.getElementById("surveyForm");
const formMessage = document.getElementById("formMessage");
const saveDraftBtn = document.getElementById("saveDraftBtn");
const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const localCount = document.getElementById("localCount");
const saveModeLabel = document.getElementById("saveModeLabel");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");

const requiredChecks = [
  () => form.elements.consent.checked,
  () => Boolean(form.elements.participantType.value),
  () => Boolean(form.elements.ageGroup.value),
  () => Boolean(form.elements.contactMethod.value),
  () => Boolean(form.querySelector('input[name="painPoint"]:checked')),
  () => Boolean(form.querySelector('input[name="frequency"]:checked')),
  () => Boolean(form.querySelector('input[name="q_ai_message"]:checked')),
  () => Boolean(form.querySelector('input[name="q_quiz"]:checked')),
  () => Boolean(form.querySelector('input[name="q_tracking"]:checked')),
  () => Boolean(form.querySelector('input[name="q_record"]:checked')),
  () => form.querySelectorAll('input[name="desiredFeatures"]:checked').length > 0,
  () => Boolean(form.querySelector('input[name="devicePreference"]:checked'))
];

function getStoredResponses() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function setStoredResponses(data) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
}

function updateLocalCount() {
  localCount.textContent = `${getStoredResponses().length}건`;
}

function setMessage(text, type = "") {
  formMessage.textContent = text;
  formMessage.className = `form-message ${type}`.trim();
}

function updateProgress() {
  const completed = requiredChecks.filter((check) => check()).length;
  const total = requiredChecks.length;
  const percent = Math.round((completed / total) * 100);
  progressText.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
}

function serializeForm(formElement) {
  const formData = new FormData(formElement);
  const result = {};

  for (const [key, value] of formData.entries()) {
    if (result[key]) {
      if (Array.isArray(result[key])) {
        result[key].push(value);
      } else {
        result[key] = [result[key], value];
      }
    } else {
      result[key] = value;
    }
  }

  if (!result.desiredFeatures) {
    result.desiredFeatures = [];
  } else if (!Array.isArray(result.desiredFeatures)) {
    result.desiredFeatures = [result.desiredFeatures];
  }

  result.submittedAt = new Date().toISOString();
  result.userAgent = navigator.userAgent;
  return result;
}

function validateMultiCheckbox() {
  const wrapper = document.querySelector(".multi-required");
  const checked = form.querySelectorAll('input[name="desiredFeatures"]:checked').length;
  if (!checked) {
    wrapper.classList.add("is-invalid");
    return false;
  }
  wrapper.classList.remove("is-invalid");
  return true;
}

function validateForm() {
  let valid = form.checkValidity();
  valid = validateMultiCheckbox() && valid;

  const requiredFields = form.querySelectorAll("[required]");
  requiredFields.forEach((field) => {
    if (field.type === "radio") return;
    if (!field.checkValidity()) {
      field.classList.add("is-invalid");
    } else {
      field.classList.remove("is-invalid");
    }
  });

  const radioGroups = [
    "painPoint",
    "frequency",
    "q_ai_message",
    "q_quiz",
    "q_tracking",
    "q_record",
    "devicePreference"
  ];

  radioGroups.forEach((name) => {
    const isChecked = form.querySelector(`input[name="${name}"]:checked`);
    form.querySelectorAll(`input[name="${name}"]`).forEach((input) => {
      input.closest("label")?.classList.toggle("is-invalid", !isChecked);
    });
  });

  return valid;
}

function saveDraft() {
  const draft = serializeForm(form);
  localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(draft));
  setMessage("임시 저장되었습니다. 같은 브라우저에서 이어서 작성할 수 있어요.", "success");
}

function loadDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(LOCAL_DRAFT_KEY));
    if (!draft) return;

    Object.entries(draft).forEach(([key, value]) => {
      if (key === "submittedAt" || key === "userAgent") return;
      const fields = form.querySelectorAll(`[name="${key}"]`);
      if (!fields.length) return;

      fields.forEach((field) => {
        if (field.type === "checkbox") {
          if (Array.isArray(value)) {
            field.checked = value.includes(field.value);
          } else {
            field.checked = value === field.value || value === "on";
          }
        } else if (field.type === "radio") {
          field.checked = field.value === value;
        } else {
          field.value = value;
        }
      });
    });
  } catch {
    // ignore
  }
}

function exportLocalResponses() {
  const blob = new Blob([JSON.stringify(getStoredResponses(), null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `eum-survey-responses-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function resetValidationUI() {
  form.querySelectorAll(".is-invalid").forEach((node) => node.classList.remove("is-invalid"));
}

let saveResponseRemote = null;

async function setupFirebaseIfPossible() {
  const enabled = Boolean(window.__ENABLE_FIREBASE__);
  const config = window.__FIREBASE_CONFIG__;

  if (!enabled || !config || !config.projectId) {
    saveModeLabel.textContent = "로컬 테스트 모드";
    return;
  }

  try {
    const [{ initializeApp }, { getFirestore, collection, addDoc }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js")
    ]);

    const app = initializeApp(config);
    const db = getFirestore(app);

    saveResponseRemote = async (payload) => {
      await addDoc(collection(db, "surveyResponses"), payload);
    };

    saveModeLabel.textContent = "Firebase 저장 모드";
  } catch (error) {
    console.error("Firebase 초기화 실패", error);
    saveModeLabel.textContent = "Firebase 오류로 로컬 모드";
  }
}

form.addEventListener("input", () => {
  updateProgress();
  setMessage("");
});

form.addEventListener("change", (event) => {
  const target = event.target;
  if (target.matches("input, select, textarea")) {
    target.classList.remove("is-invalid");
  }
  validateMultiCheckbox();
  updateProgress();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  resetValidationUI();

  if (!validateForm()) {
    setMessage("필수 항목을 모두 입력해 주세요.", "error");
    updateProgress();
    return;
  }

  const payload = serializeForm(form);

  try {
    if (saveResponseRemote) {
      await saveResponseRemote(payload);
      setMessage("설문이 제출되었습니다. Firebase에 응답이 저장되었어요.", "success");
    } else {
      const existing = getStoredResponses();
      existing.push(payload);
      setStoredResponses(existing);
      setMessage("설문이 제출되었습니다. 현재는 브라우저 로컬 저장으로 보관했어요.", "success");
      updateLocalCount();
    }

    localStorage.removeItem(LOCAL_DRAFT_KEY);
    form.reset();
    updateProgress();
  } catch (error) {
    console.error(error);
    const existing = getStoredResponses();
    existing.push({ ...payload, saveFallback: true });
    setStoredResponses(existing);
    updateLocalCount();
    setMessage("원격 저장에 실패해 로컬에만 저장했습니다. Firebase 설정을 확인해 주세요.", "error");
  }
});

form.addEventListener("reset", () => {
  window.setTimeout(() => {
    resetValidationUI();
    setMessage("");
    updateProgress();
  }, 0);
});

saveDraftBtn.addEventListener("click", saveDraft);
exportBtn.addEventListener("click", exportLocalResponses);
clearBtn.addEventListener("click", () => {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
  localStorage.removeItem(LOCAL_DRAFT_KEY);
  updateLocalCount();
  setMessage("로컬 저장 응답과 임시 저장 데이터를 비웠습니다.", "success");
});

document.addEventListener("DOMContentLoaded", async () => {
  loadDraft();
  updateLocalCount();
  updateProgress();
  await setupFirebaseIfPossible();
});
