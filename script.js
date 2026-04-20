document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("karateForm");
  const clubInput = document.getElementById("club");

  const typeSelect = document.getElementById("type");
  const entryToggle = document.getElementById("entryToggle");
  const toggleOptions = document.querySelectorAll("#entryToggle .entry-toggle-option");

  const sportivSection = document.getElementById("sportivFields");
  const echipaSection = document.getElementById("echipaFields");

  const paymentsSportiviBtn = document.getElementById("plati-sportivi-btn");
  const paymentsEchipeBtn = document.getElementById("plati-echipe-btn");

  const popupModal = document.getElementById("popupModal");
  const popupText = document.getElementById("popupText");
  const closeBtn = document.querySelector(".close-btn");
  const modalOverlay = document.querySelector(".modal-overlay");

  const teamEventTypeSelect = document.getElementById("teamEventType");
  const teamEventToggle = document.getElementById("teamEventToggle");
  const teamEventToggleOptions = document.querySelectorAll("#teamEventToggle .entry-toggle-option");
  const genderEchipaSelect = document.getElementById("genderEchipa");
  const teamValidationInfo = document.getElementById("teamValidationInfo");
  const teamMembersContainer = document.getElementById("teamMembersContainer");
  const submitBtn = document.getElementById("submitBtn");

  const DEFAULT_TYPE = "sportiv";
  const DEFAULT_TEAM_EVENT = "kata_echipe";

  if (!form || !typeSelect || !sportivSection || !echipaSection) {
    console.error("Lipsesc elemente esențiale din formular.");
    return;
  }

  function showPopup(message) {
    if (!popupModal || !popupText) return;
    popupText.textContent = message;
    popupModal.classList.remove("hidden");
  }

  function hidePopup() {
    if (!popupModal) return;
    popupModal.classList.add("hidden");
  }

  function getUrlClubName() {
    const params = new URLSearchParams(window.location.search);
    return params.get("club") || "";
  }

  function initializeClubFromUrl() {
    if (!clubInput) return;
    clubInput.value = getUrlClubName();
  }

  function initializePaymentLinks() {
    const query = window.location.search || "";
    if (paymentsSportiviBtn) {
      paymentsSportiviBtn.href = `./plati/plati_sportivi.html${query}`;
    }
    if (paymentsEchipeBtn) {
      paymentsEchipeBtn.href = `./plati/plati_echipe.html${query}`;
    }
  }

  function getFieldsFromSection(section) {
    return section.querySelectorAll("input, select, textarea");
  }

  function clearSection(section) {
    const fields = getFieldsFromSection(section);

    fields.forEach((field) => {
      if (field === clubInput) return;

      if (field.type === "checkbox" || field.type === "radio") {
        field.checked = false;
        return;
      }

      if (field.tagName === "SELECT") {
        field.selectedIndex = 0;
        return;
      }

      field.value = "";
    });
  }

  function setRequiredForSection(section, shouldBeRequired) {
    const fields = section.querySelectorAll("input, select, textarea");

    fields.forEach((field) => {
      if (field === clubInput) return;
      if (field.type === "checkbox" || field.type === "radio") return;
      field.required = shouldBeRequired;
    });
  }

  function updateRequiredFields(activeType) {
    const isSportiv = activeType === "sportiv";
    setRequiredForSection(sportivSection, isSportiv);
    setRequiredForSection(echipaSection, !isSportiv);
  }

  function updateToggleUI(type) {
    if (entryToggle) {
      entryToggle.setAttribute("data-active", type);
    }

    toggleOptions.forEach((option) => {
      const isActive = option.dataset.type === type;
      option.classList.toggle("active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });
  }

  function updatePanels(type) {
    const isSportiv = type === "sportiv";

    sportivSection.classList.toggle("active-panel", isSportiv);
    sportivSection.classList.toggle("hidden-panel", !isSportiv);

    echipaSection.classList.toggle("active-panel", !isSportiv);
    echipaSection.classList.toggle("hidden-panel", isSportiv);
  }

  function setEntryType(type, options = {}) {
    const { clearInactiveSection = false } = options;
    const normalizedType = type === "echipa" ? "echipa" : "sportiv";
    const isSportiv = normalizedType === "sportiv";

    typeSelect.value = normalizedType;
    updateToggleUI(normalizedType);
    updatePanels(normalizedType);
    updateRequiredFields(normalizedType);

    if (clearInactiveSection) {
      if (isSportiv) {
        clearSection(echipaSection);
        resetTeamDefaults();
      } else {
        clearSection(sportivSection);
      }
    }

    if (!isSportiv) {
      syncTeamEventUI();
      renderTeamMembers();
      updateTeamValidationState();
    }
  }

  function getCheckedValues(selector) {
    return Array.from(document.querySelectorAll(selector)).map((element) => element.value);
  }

  function getSelectedProbes(type) {
    if (type === "sportiv") {
      return getCheckedValues('input[name="probaSportiv"]:checked');
    }

    const teamEvent = getCurrentTeamEvent();
    return [teamEvent];
  }

  function getInputValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
  }

  function getSelectValue(id) {
    const element = document.getElementById(id);
    return element ? element.value : "";
  }

  function buildSportivData() {
    return {
      tip: "sportiv",
      club: clubInput ? clubInput.value.trim() : "",
      probe: getSelectedProbes("sportiv"),
      gen: getSelectValue("genderSportiv"),
      nume: getInputValue("name"),
      varsta: getInputValue("age"),
      kg: getInputValue("kg"),
      kyu: getSelectValue("kyu")
    };
  }

  function getCurrentTeamEvent() {
    return teamEventTypeSelect?.value === "kumite_echipe" ? "kumite_echipe" : "kata_echipe";
  }

  function getCurrentTeamGender() {
    return getSelectValue("genderEchipa");
  }

  function getRequiredMembersCount() {
    const eventType = getCurrentTeamEvent();
    const gender = getCurrentTeamGender();

    if (eventType === "kata_echipe") {
      return 3;
    }

    if (eventType === "kumite_echipe" && gender === "Feminin") {
      return 3;
    }

    if (eventType === "kumite_echipe" && gender === "Masculin") {
      return 5;
    }

    return 0;
  }

  function getRequiredCategoryLabels() {
    const eventType = getCurrentTeamEvent();
    const gender = getCurrentTeamGender();

    if (eventType === "kata_echipe") {
      return ["Sportiv 1", "Sportiv 2", "Sportiv 3"];
    }

    if (eventType === "kumite_echipe" && gender === "Feminin") {
      return [
        "Sportivă 1 • 14-15 ani",
        "Sportivă 2 • 16-17 ani",
        "Sportivă 3 • 18+ ani"
      ];
    }

    if (eventType === "kumite_echipe" && gender === "Masculin") {
      return [
        "Sportiv 1 • 12-13 ani",
        "Sportiv 2 • 14-15 ani",
        "Sportiv 3 • 16-17 ani",
        "Sportiv 4 • 18-29 ani",
        "Sportiv 5 • 30+ ani"
      ];
    }

    return [];
  }

  function buildKyuOptions() {
    return `
      <option value="" disabled selected>Selectează gradul</option>
      <optgroup label="Kyu">
        <option value="10 Kyu">10 Kyu</option>
        <option value="9 Kyu">9 Kyu</option>
        <option value="8 Kyu">8 Kyu</option>
        <option value="7 Kyu">7 Kyu</option>
        <option value="6 Kyu">6 Kyu</option>
        <option value="5 Kyu">5 Kyu</option>
        <option value="4 Kyu">4 Kyu</option>
        <option value="3 Kyu">3 Kyu</option>
        <option value="2 Kyu">2 Kyu</option>
        <option value="1 Kyu">1 Kyu</option>
      </optgroup>
      <optgroup label="Dan">
        <option value="1 Dan">1 Dan</option>
        <option value="2 Dan">2 Dan</option>
        <option value="3 Dan">3 Dan</option>
        <option value="4 Dan">4 Dan</option>
        <option value="5 Dan">5 Dan</option>
        <option value="6 Dan">6 Dan</option>
        <option value="7 Dan">7 Dan</option>
        <option value="8 Dan">8 Dan</option>
        <option value="9 Dan">9 Dan</option>
        <option value="10 Dan">10 Dan</option>
      </optgroup>
    `;
  }

  function buildTeamMemberCard(index, label) {
    const i = index + 1;

    return `
      <article class="team-member-card">
        <div class="member-badge">
          <span class="member-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="4"></circle>
              <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"></path>
            </svg>
          </span>
          <div class="member-badge-text">
            <span class="member-badge-label">Membru echipă</span>
            <span class="member-badge-name">${label}</span>
          </div>
        </div>

        <div class="form-grid team-member-grid">
          <div class="field-group">
            <label for="teamMember${i}">Nume</label>
            <input type="text" id="teamMember${i}" name="teamMember${i}" placeholder="Nume membru ${i}" />
          </div>

          <div class="field-group">
            <label for="age${i}">Vârstă</label>
            <input type="number" id="age${i}" name="age${i}" placeholder="Ex: 16" min="1" />
          </div>

          <div class="field-group field-group-full">
            <label for="kyu${i}">Grad</label>
            <select id="kyu${i}" name="kyu${i}">
              ${buildKyuOptions()}
            </select>
          </div>
        </div>
      </article>
    `;
  }

  function renderTeamMembers() {
    if (!teamMembersContainer) return;

    const count = getRequiredMembersCount();
    const labels = getRequiredCategoryLabels();

    if (!count) {
      teamMembersContainer.innerHTML = "";
      return;
    }

    teamMembersContainer.innerHTML = Array.from({ length: count }, (_, index) =>
      buildTeamMemberCard(index, labels[index] || `Sportiv ${index + 1}`)
    ).join("");
  }

  function syncTeamEventToggleUI() {
    const selectedEvent = getCurrentTeamEvent();

    if (teamEventToggle) {
      teamEventToggle.setAttribute("data-active", selectedEvent);
    }

    teamEventToggleOptions.forEach((option) => {
      const isActive = option.dataset.teamEvent === selectedEvent;
      option.classList.toggle("active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });
  }

  function syncTeamEventUI() {
    syncTeamEventToggleUI();
    updateTeamValidationInfo();
  }

  function updateTeamValidationInfo() {
    if (!teamValidationInfo) return;

    const eventType = getCurrentTeamEvent();
    const gender = getCurrentTeamGender();

    if (eventType === "kata_echipe") {
      teamValidationInfo.textContent = "Kata echipe necesită 3 sportivi.";
      teamValidationInfo.className = "team-validation-info";
      return;
    }

    if (!gender) {
      teamValidationInfo.textContent =
        "Selectează genul echipei pentru a configura automat membrii și validarea la kumite echipe.";
      teamValidationInfo.className = "team-validation-info";
      return;
    }

    if (eventType === "kumite_echipe" && gender === "Feminin") {
      teamValidationInfo.textContent =
        "Kumite echipe feminin necesită exact 3 sportive: una de 14-15 ani, una de 16-17 ani și una de 18+ ani.";
      teamValidationInfo.className = "team-validation-info";
      return;
    }

    if (eventType === "kumite_echipe" && gender === "Masculin") {
      teamValidationInfo.textContent =
        "Kumite echipe masculin necesită exact 5 sportivi: 12-13 ani, 14-15 ani, 16-17 ani, 18-29 ani și 30+ ani.";
      teamValidationInfo.className = "team-validation-info";
    }
  }

  function getAgeCategory(age) {
    const numericAge = Number(age);

    if (!Number.isFinite(numericAge) || numericAge <= 0) {
      return null;
    }

    if (numericAge >= 12 && numericAge <= 13) return "12-13";
    if (numericAge >= 14 && numericAge <= 15) return "14-15";
    if (numericAge >= 16 && numericAge <= 17) return "16-17";
    if (numericAge >= 18 && numericAge <= 29) return "18-29";
    if (numericAge >= 30) return "30+";

    return "invalid";
  }

  function getTeamMembersData() {
    const count = getRequiredMembersCount();

    return Array.from({ length: count }, (_, index) => {
      const i = index + 1;

      return {
        nume: getInputValue(`teamMember${i}`),
        varsta: getInputValue(`age${i}`),
        kyu: getSelectValue(`kyu${i}`),
        gen: getSelectValue("genderEchipa")
      };
    });
  }

  function buildEchipaData() {
    return {
      tip: "echipa",
      club: clubInput ? clubInput.value.trim() : "",
      probe: getSelectedProbes("echipa"),
      gen: getSelectValue("genderEchipa"),
      tipProbaEchipa: getCurrentTeamEvent(),
      membri: getTeamMembersData()
    };
  }

  function validateSportivData(data) {
    if (!data.club) return "Numele clubului este obligatoriu!";
    if (!data.gen) return "Selectați genul sportivului!";
    if (!data.nume || !data.varsta || !data.kg || !data.kyu) {
      return "Completați toate datele sportivului!";
    }
    if (!data.probe.length) return "Selectați cel puțin o probă!";
    return null;
  }

  function validateKataTeam(data) {
    if (data.membri.length !== 3) {
      return "Kata echipe trebuie să conțină exact 3 sportivi!";
    }

    for (let i = 0; i < data.membri.length; i += 1) {
      const membru = data.membri[i];
      if (!membru.nume || !membru.varsta || !membru.kyu) {
        return `Completați toate datele pentru sportivul ${i + 1}!`;
      }
    }

    return null;
  }

  function validateKumiteFemaleTeam(data) {
    if (data.membri.length !== 3) {
      return "Kumite echipe feminin trebuie să conțină exact 3 sportive!";
    }

    for (let i = 0; i < data.membri.length; i += 1) {
      const membru = data.membri[i];
      if (!membru.nume || !membru.varsta || !membru.kyu) {
        return `Completați toate datele pentru sportiva ${i + 1}!`;
      }
    }

    const categories = data.membri.map((membru) => getAgeCategory(membru.varsta));

    if (categories.includes("invalid") || categories.includes(null)) {
      return "Vârstele pentru kumite echipe feminin trebuie să fie de minimum 14 ani.";
    }

    const count14_15 = categories.filter((c) => c === "14-15").length;
    const count16_17 = categories.filter((c) => c === "16-17").length;
    const countAdult = categories.filter((c) => c === "18-29" || c === "30+").length;

    if (count14_15 !== 1 || count16_17 !== 1 || countAdult !== 1) {
      return "Pentru kumite echipe feminin trebuie să existe: 1 sportivă de 14-15 ani, 1 sportivă de 16-17 ani și 1 sportivă de 18+ ani.";
    }

    return null;
  }

  function validateKumiteMaleTeam(data) {
    if (data.membri.length !== 5) {
      return "Kumite echipe masculin trebuie să conțină exact 5 sportivi!";
    }

    for (let i = 0; i < data.membri.length; i += 1) {
      const membru = data.membri[i];
      if (!membru.nume || !membru.varsta || !membru.kyu) {
        return `Completați toate datele pentru sportivul ${i + 1}!`;
      }
    }

    const categories = data.membri.map((membru) => getAgeCategory(membru.varsta));

    if (categories.includes("invalid") || categories.includes(null)) {
      return "Pentru kumite echipe masculin, vârsta minimă acceptată este 12 ani.";
    }

    const validCounts =
      categories.filter((c) => c === "12-13").length === 1 &&
      categories.filter((c) => c === "14-15").length === 1 &&
      categories.filter((c) => c === "16-17").length === 1 &&
      categories.filter((c) => c === "18-29").length === 1 &&
      categories.filter((c) => c === "30+").length === 1;

    if (!validCounts) {
      return "Pentru kumite echipe masculin trebuie să existe exact câte 1 sportiv din categoriile: 12-13, 14-15, 16-17, 18-29 și 30+ ani.";
    }

    return null;
  }

  function validateEchipaData(data) {
    if (!data.club) return "Numele clubului este obligatoriu!";
    if (!data.gen) return "Selectați genul echipei!";
    if (!data.probe.length) return "Selectați o probă pentru echipă!";

    if (data.tipProbaEchipa === "kata_echipe") {
      return validateKataTeam(data);
    }

    if (data.tipProbaEchipa === "kumite_echipe" && data.gen === "Feminin") {
      return validateKumiteFemaleTeam(data);
    }

    if (data.tipProbaEchipa === "kumite_echipe" && data.gen === "Masculin") {
      return validateKumiteMaleTeam(data);
    }

    return "Datele echipei nu sunt valide.";
  }

  function validateFormData(type, data) {
    return type === "sportiv" ? validateSportivData(data) : validateEchipaData(data);
  }

  function buildSuccessMessage(result, type) {
    const introduse = Array.isArray(result?.introduse) ? result.introduse : [];
    const nereusite = Array.isArray(result?.nereusite) ? result.nereusite : [];

    if (type === "sportiv") {
      let message = `Sportivul ${result?.nume || "selectat"} a fost înscris la: ${
        introduse.length ? introduse.join(", ") : "nimic"
      }.`;

      if (nereusite.length) {
        message += `\nNu a fost înscris la: ${nereusite.join(", ")}.`;
      }

      return message;
    }

    let message = `Echipa a fost înscrisă la: ${introduse.length ? introduse.join(", ") : "nimic"}.`;

    if (nereusite.length) {
      message += `\nNu a fost înscrisă la: ${nereusite.join(", ")}.`;
    }

    return message;
  }

  async function submitData(type, data) {
    const endpoint =
      type === "sportiv"
        ? "https://sitedbsportdatamicro.onrender.com/api/sportivi/adauga"
        : "https://sitedbsportdatamicro.onrender.com/api/echipe/adauga";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    let responseData = null;

    try {
      responseData = await response.json();
    } catch {
      responseData = null;
    }

    if (!response.ok) {
      const backendMessage =
        responseData?.message ||
        responseData?.error ||
        "Server în mentenanță";

      throw new Error(backendMessage);
    }

    return responseData;
  }

  function resetTeamDefaults() {
    if (teamEventTypeSelect) {
      teamEventTypeSelect.value = DEFAULT_TEAM_EVENT;
    }

    if (genderEchipaSelect) {
      genderEchipaSelect.selectedIndex = 0;
    }

    syncTeamEventUI();
    renderTeamMembers();
    updateTeamValidationState();
  }

  function resetFormPreservingContext() {
    form.reset();
    initializeClubFromUrl();
    setEntryType(DEFAULT_TYPE, { clearInactiveSection: false });
    resetTeamDefaults();
    updateTeamValidationState();
  }

  function initializeModal() {
    if (closeBtn) {
      closeBtn.addEventListener("click", hidePopup);
    }

    if (modalOverlay) {
      modalOverlay.addEventListener("click", hidePopup);
    }

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && popupModal && !popupModal.classList.contains("hidden")) {
        hidePopup();
      }
    });
  }

  function setTeamEventType(nextEventType) {
    if (!teamEventTypeSelect) return;

    teamEventTypeSelect.value = nextEventType === "kumite_echipe" ? "kumite_echipe" : "kata_echipe";
    syncTeamEventUI();
    renderTeamMembers();
    updateTeamValidationState();
  }

  function initializeTypeControls() {
    setEntryType(typeSelect.value || DEFAULT_TYPE, { clearInactiveSection: false });

    typeSelect.addEventListener("change", (event) => {
      setEntryType(event.target.value, { clearInactiveSection: true });
    });

    toggleOptions.forEach((option) => {
      option.addEventListener("click", () => {
        const selectedType = option.dataset.type || DEFAULT_TYPE;
        setEntryType(selectedType, { clearInactiveSection: true });
      });
    });
  }

  function initializeTeamEventControls() {
    if (!teamEventTypeSelect) return;

    syncTeamEventUI();
    renderTeamMembers();

    teamEventToggleOptions.forEach((option) => {
      option.addEventListener("click", () => {
        const selectedEvent = option.dataset.teamEvent || DEFAULT_TEAM_EVENT;
        setTeamEventType(selectedEvent);
      });
    });

    if (genderEchipaSelect) {
      genderEchipaSelect.addEventListener("change", () => {
        renderTeamMembers();
        updateTeamValidationState();
      });
    }

    if (teamMembersContainer) {
      teamMembersContainer.addEventListener("input", () => {
        updateTeamValidationState();
      });

      teamMembersContainer.addEventListener("change", () => {
        updateTeamValidationState();
      });
    }
  }

  function setSubmitButtonState(isDisabled) {
    if (!submitBtn) return;
    submitBtn.disabled = isDisabled;
  }

  function updateTeamValidationState() {
    updateTeamValidationInfo();

    const activeType = typeSelect.value === "echipa" ? "echipa" : "sportiv";

    if (activeType !== "echipa") {
      setSubmitButtonState(false);
      return;
    }

    const data = buildEchipaData();
    const validationError = validateEchipaData(data);

    if (!validationError) {
      updateTeamValidationInfo();
      setSubmitButtonState(false);
      return;
    }

    if (teamValidationInfo) {
      teamValidationInfo.textContent = validationError;
      teamValidationInfo.className = "team-validation-info error";
    }

    setSubmitButtonState(true);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (submitBtn) {
      submitBtn.disabled = true;
    }

    const type = typeSelect.value === "echipa" ? "echipa" : "sportiv";
    const data = type === "sportiv" ? buildSportivData() : buildEchipaData();

    const validationError = validateFormData(type, data);
    if (validationError) {
      showPopup(validationError);
      updateTeamValidationState();

      if (submitBtn && type === "sportiv") {
        submitBtn.disabled = false;
      }
      return;
    }

    try {
      const result = await submitData(type, data);
      const message = buildSuccessMessage(result, type);

      showPopup(message);
      resetFormPreservingContext();
    } catch (error) {
      showPopup(error.message || "Server în mentenanță");
    } finally {
      updateTeamValidationState();
      if (type === "sportiv" && submitBtn) {
        submitBtn.disabled = false;
      }
    }
  });

  initializeClubFromUrl();
  initializePaymentLinks();
  initializeModal();
  initializeTypeControls();
  initializeTeamEventControls();
  updateTeamValidationState();
});