const themeToggle = document.getElementById("theme-toggle");
const htmlEl = document.documentElement;
const dobInput = document.getElementById("dob-input");
const clearBtn = document.getElementById("clear-btn");
const resultCard = document.getElementById("result-card");
const errorText = document.getElementById("error-text");
const mhrValue = document.getElementById("mhr-value");
const parsedDobValue = document.getElementById("parsed-dob-value");
const exactAgeValue = document.getElementById("exact-age-value");
const eqStep1 = document.getElementById("eq-step-1");
const eqStep2 = document.getElementById("eq-step-2");

// --- 1. Theme Toggle Logic ---
const savedTheme = localStorage.getItem("mhr-theme") || "dark";
htmlEl.setAttribute("data-theme", savedTheme);

themeToggle.addEventListener("click", () => {
  const current = htmlEl.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  htmlEl.setAttribute("data-theme", next);
  localStorage.setItem("mhr-theme", next);
});

// --- 2. Intelligent Date Parser ---
const MONTHS = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11
};

function parseFlexibleDate(raw) {
  let str = raw.trim().toLowerCase();
  if (!str) return null;

  str = str.replace(/\b(\d+)(st|nd|rd|th)\b/g, "$1");
  str = str.replace(/[,/.-]+/g, " ").replace(/\s+/g, " ").trim();

  const parts = str.split(" ");
  if (parts.length !== 3) return null;

  let year, month, day;
  const monthIdx = parts.findIndex((p) => MONTHS[p] !== undefined);

  if (monthIdx !== -1) {
    month = MONTHS[parts[monthIdx]];
    const nums = parts
      .filter((_, i) => i !== monthIdx)
      .map((p) => (/^\d+$/.test(p) ? parseInt(p, 10) : NaN));

    if (nums.some(isNaN)) return null;

    if (nums[0] >= 1000) {
      year = nums[0];
      day = nums[1];
    } else if (nums[1] >= 1000) {
      year = nums[1];
      day = nums[0];
    } else {
      return null;
    }
  } else {
    const nums = parts.map((p) => (/^\d+$/.test(p) ? parseInt(p, 10) : NaN));
    if (nums.some(isNaN)) return null;

    if (nums[0] >= 1000) {
      [year, month, day] = [nums[0], nums[1] - 1, nums[2]];
    } else if (nums[2] >= 1000) {
      year = nums[2];
      if (nums[0] > 12) {
        day = nums[0];
        month = nums[1] - 1;
      } else {
        month = nums[0] - 1;
        day = nums[1];
      }
    } else {
      return null;
    }
  }

  const dateObj = new Date(year, month, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month ||
    dateObj.getDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  if (dateObj > today || year < 1900) return null;

  return dateObj;
}

// --- 3. Exact Age & HUNT Formula Calculation ---
function calculateExactAge(dob, today) {
  let years = today.getFullYear() - dob.getFullYear();

  const thisYearBirthday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
  let lastBirthday, nextBirthday;

  if (today < thisYearBirthday) {
    years -= 1;
    lastBirthday = new Date(today.getFullYear() - 1, dob.getMonth(), dob.getDate());
    nextBirthday = thisYearBirthday;
  } else {
    lastBirthday = thisYearBirthday;
    nextBirthday = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }

  const msSinceLast = today - lastBirthday;
  const msInYear = nextBirthday - lastBirthday;
  const fractionalYear = msSinceLast / msInYear;

  return years + fractionalYear;
}

function updateUI() {
  const val = dobInput.value;
  clearBtn.classList.toggle("hidden", val.trim().length === 0);

  if (!val.trim()) {
    resultCard.classList.add("hidden");
    errorText.classList.add("hidden");
    return;
  }

  const dob = parseFlexibleDate(val);

  if (!dob) {
    resultCard.classList.add("hidden");
    if (val.trim().length >= 8) {
      errorText.classList.remove("hidden");
    } else {
      errorText.classList.add("hidden");
    }
    return;
  }

  const today = new Date();
  // Truncate age to a whole number BEFORE calculating the formula
  const exactAge = Math.floor(calculateExactAge(dob, today));
  const ageProduct = 0.64 * exactAge;
  const mhr = 211 - ageProduct;

  const formattedDob = dob.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  // Display whole-number MHR (truncated, not rounded) and whole-number age
  mhrValue.textContent = Math.floor(mhr);
  parsedDobValue.textContent = formattedDob;
  exactAgeValue.textContent = `${exactAge} years`;

  // Exact formula breakdown using the whole-number age
  eqStep1.innerHTML = `1. 0.64 × ${exactAge} = <strong>${Number(ageProduct.toFixed(4))}</strong>`;
  eqStep2.innerHTML = `2. 211 − ${Number(ageProduct.toFixed(4))} = <strong>${Number(mhr.toFixed(4))}</strong>`;

  errorText.classList.add("hidden");
  resultCard.classList.remove("hidden");
}

dobInput.addEventListener("input", updateUI);

clearBtn.addEventListener("click", () => {
  dobInput.value = "";
  dobInput.focus();
  updateUI();
});