import {
  initConfirmPaymentModal,
  openConfirmPaymentModal
} from "../components/confirm-payment-modal.js";

document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const club = (urlParams.get("club") || "").trim();

  const clubNameElement = document.getElementById("club-name");
  const totalEntriesElement = document.getElementById("total-entries");
  const totalSumaElement = document.getElementById("total-suma");
  const tfootTotalElement = document.getElementById("tfoot-total");
  const tbody = document.getElementById("paymentsTableBody");
  const tableStatus = document.getElementById("table-status");
  const feedbackMessage = document.getElementById("feedbackMessage");
  const emptyState = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchInput");
  const confirmModalContainer = document.getElementById("confirm-modal-container");

  const API_BASE_URL = "https://sitedbsportdatamicro.onrender.com";
  const LIST_ENDPOINT = "/api/plati/echipe";
  const MARK_PAID_ENDPOINT = (id) => `/api/plati/echipe/${id}/achita`;
  const MARK_UNPAID_ENDPOINT = (id) => `/api/plati/echipe/${id}/achita`;

  let allPayments = [];
  let filteredPayments = [];
  let pendingPaymentAction = null;
  let isSubmittingPaymentAction = false;

  function formatCurrency(value) {
    return `${Number(value) || 0} RON`;
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
  }

  function isPaid(value) {
    return value === 1 || value === true || value === "1";
  }

  function showFeedback(message, type = "info") {
    if (!feedbackMessage) return;
    feedbackMessage.textContent = message;
    feedbackMessage.classList.remove("hidden", "error", "success", "info");
    feedbackMessage.classList.add(type);
  }

  function hideFeedback() {
    if (!feedbackMessage) return;
    feedbackMessage.textContent = "";
    feedbackMessage.classList.add("hidden");
    feedbackMessage.classList.remove("error", "success", "info");
  }

  function setSummary(entriesCount, totalAmount) {
    if (totalEntriesElement) {
      totalEntriesElement.textContent = String(entriesCount);
    }

    if (totalSumaElement) {
      totalSumaElement.textContent = formatCurrency(totalAmount);
    }

    if (tfootTotalElement) {
      tfootTotalElement.textContent = formatCurrency(totalAmount);
    }
  }

  function setEmptyState(isVisible) {
    if (!emptyState) return;
    emptyState.classList.toggle("hidden", !isVisible);
  }

  function clearTable() {
    if (tbody) {
      tbody.innerHTML = "";
    }
  }

  function updateStatus(text) {
    if (tableStatus) {
      tableStatus.textContent = text;
    }
  }

  function calculateTotal(data) {
    return data.reduce((sum, plata) => sum + (Number(plata?.suma) || 0), 0);
  }

  function getSearchTerm() {
    return normalizeText(searchInput?.value || "");
  }

  function getDisplayName(plata) {
    return (
      plata?.numeEchipa ||
      plata?.numeSportiv ||
      plata?.teamName ||
      plata?.nume ||
      "Fără nume"
    );
  }

  function applyFilterOnly() {
    const searchTerm = getSearchTerm();

    if (!searchTerm) {
      filteredPayments = [...allPayments];
      return;
    }

    filteredPayments = allPayments.filter((plata) => {
      const nume = normalizeText(getDisplayName(plata));
      return nume.includes(searchTerm);
    });
  }

  function buildStatusButton(plata) {
    const paid = isPaid(plata?.achitat);

    return `
      <button
        type="button"
        class="payment-toggle ${paid ? "is-paid" : "is-unpaid"}"
        data-payment-id="${plata?.id ?? ""}"
        data-paid="${paid ? "1" : "0"}"
        aria-pressed="${paid ? "true" : "false"}"
        title="${paid ? "Apasă pentru a confirma anularea plății" : "Apasă pentru a confirma plata"}"
      >
        <span class="payment-toggle-track">
          <span class="payment-toggle-thumb"></span>
        </span>
        <span class="payment-toggle-label">
          ${paid ? "Achitat" : "Neachitat"}
        </span>
      </button>
    `;
  }

  function createRow(plata, index) {
    const tr = document.createElement("tr");
    tr.dataset.paymentId = String(plata?.id ?? "");

    tr.innerHTML = `
      <td>
        <span class="index-badge">${index + 1}</span>
      </td>
      <td>
        <div class="name-cell">
          <span class="name-primary">${getDisplayName(plata)}</span>
        </div>
      </td>
      <td>
        <span class="amount-badge">${formatCurrency(plata?.suma)}</span>
      </td>
      <td>
        ${buildStatusButton(plata)}
      </td>
    `;

    return tr;
  }

  function renderRows(data) {
    if (!tbody) return;

    clearTable();

    data.forEach((plata, index) => {
      tbody.appendChild(createRow(plata, index));
    });

    setSummary(data.length, calculateTotal(data));
  }

  function updateView() {
    applyFilterOnly();
    renderRows(filteredPayments);
    setEmptyState(filteredPayments.length === 0);

    if (!club) {
      updateStatus("Club lipsă");
      return;
    }

    if (!allPayments.length) {
      updateStatus("Fără rezultate");
      return;
    }

    updateStatus(`${filteredPayments.length} înregistrări`);

    if (filteredPayments.length === 0 && getSearchTerm()) {
      showFeedback("Nu există rezultate pentru căutarea introdusă.", "info");
      return;
    }

    hideFeedback();
  }

  async function loadConfirmPaymentModal() {
    if (!confirmModalContainer) return;

    const response = await fetch("../components/confirm-payment-modal.html");
    if (!response.ok) {
      throw new Error("Nu s-a putut încărca componenta de confirmare.");
    }

    confirmModalContainer.innerHTML = await response.text();
    initConfirmPaymentModal();
  }

  async function fetchPayments() {
    const response = await fetch(
      `${API_BASE_URL}${LIST_ENDPOINT}?club=${encodeURIComponent(club)}`
    );

    if (!response.ok) {
      throw new Error("Nu s-au putut prelua plățile.");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  }

  async function sendToggleRequest(payment) {
    const currentlyPaid = isPaid(payment.achitat);
    const endpoint = currentlyPaid
      ? MARK_UNPAID_ENDPOINT(payment.id)
      : MARK_PAID_ENDPOINT(payment.id);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "PUT"
    });

    if (!response.ok) {
      throw new Error(
        currentlyPaid
          ? "Nu s-a putut anula statusul de achitat."
          : "Nu s-a putut marca plata ca achitată."
      );
    }

    return !currentlyPaid;
  }

  function setButtonLoading(button, isLoading) {
    if (!button) return;
    button.disabled = isLoading;
    button.classList.toggle("is-loading", isLoading);
  }

  function updatePaymentInMemory(paymentId, nextPaidValue) {
    allPayments = allPayments.map((payment) => {
      if (String(payment.id) !== String(paymentId)) {
        return payment;
      }

      return {
        ...payment,
        achitat: nextPaidValue ? 1 : 0
      };
    });
  }

  async function executePendingPaymentAction() {
    if (!pendingPaymentAction || isSubmittingPaymentAction) {
      return;
    }

    const { paymentId, previousPaidState, teamName } = pendingPaymentAction;

    const payment = allPayments.find(
      (item) => String(item.id) === String(paymentId)
    );

    if (!payment) {
      showFeedback("Plata selectată nu a mai fost găsită.", "error");
      pendingPaymentAction = null;
      return;
    }

    const button = tbody?.querySelector(
      `.payment-toggle[data-payment-id="${paymentId}"]`
    );

    try {
      isSubmittingPaymentAction = true;

      if (button) {
        setButtonLoading(button, true);
      }

      const nextPaidState = await sendToggleRequest(payment);
      updatePaymentInMemory(paymentId, nextPaidState);
      updateView();

      showFeedback(
        nextPaidState
          ? `Plata pentru ${teamName} a fost marcată ca achitată.`
          : `Plata pentru ${teamName} a fost marcată ca neachitată.`,
        "success"
      );
    } catch (error) {
      console.error("Eroare la actualizarea statusului plății:", error);

      updatePaymentInMemory(paymentId, previousPaidState);
      updateView();

      showFeedback(
        error.message || "A apărut o eroare la actualizarea plății.",
        "error"
      );
    } finally {
      const refreshedButton = tbody?.querySelector(
        `.payment-toggle[data-payment-id="${paymentId}"]`
      );

      if (refreshedButton) {
        setButtonLoading(refreshedButton, false);
      }

      pendingPaymentAction = null;
      isSubmittingPaymentAction = false;
    }
  }

  async function handleToggleClick(button) {
    if (!button) return;

    const paymentId = button.dataset.paymentId;

    if (!paymentId) {
      showFeedback("Lipsește id-ul plății.", "error");
      return;
    }

    const payment = allPayments.find(
      (item) => String(item.id) === String(paymentId)
    );

    if (!payment) {
      showFeedback("Plata selectată nu a fost găsită.", "error");
      return;
    }

    const previousPaidState = isPaid(payment.achitat);
    const teamName = getDisplayName(payment);

    pendingPaymentAction = {
      paymentId,
      previousPaidState,
      teamName
    };

    const confirmed = await openConfirmPaymentModal({
      title: previousPaidState ? "Anulezi plata?" : "Marchezi ca achitat?",
      message: previousPaidState
        ? `Sigur vrei să marchezi plata pentru ${teamName} ca neachitată?`
        : `Sigur vrei să marchezi plata pentru ${teamName} ca achitată?`,
      confirmText: previousPaidState ? "Da, anulează" : "Da, marchează",
      danger: previousPaidState,
      icon: previousPaidState ? "!" : "✓"
    });

    if (!confirmed) {
      pendingPaymentAction = null;
      return;
    }

    await executePendingPaymentAction();
  }

  async function loadPayments() {
    if (!club) {
      if (clubNameElement) {
        clubNameElement.textContent = "—";
      }

      clearTable();
      setSummary(0, 0);
      setEmptyState(true);
      updateStatus("Club lipsă");
      showFeedback("Lipsește parametrul club din URL.", "error");
      return;
    }

    if (clubNameElement) {
      clubNameElement.textContent = club;
    }

    hideFeedback();
    setEmptyState(false);
    setSummary(0, 0);
    clearTable();
    updateStatus("Se încarcă...");

    try {
      allPayments = await fetchPayments();
      filteredPayments = [...allPayments];

      if (!allPayments.length) {
        clearTable();
        setSummary(0, 0);
        setEmptyState(true);
        updateStatus("Fără rezultate");
        showFeedback("Nu există plăți pentru clubul selectat.", "info");
        return;
      }

      updateView();
      showFeedback("Datele au fost încărcate cu succes.", "success");
    } catch (error) {
      console.error("Eroare la încărcare:", error);

      allPayments = [];
      filteredPayments = [];

      clearTable();
      setSummary(0, 0);
      setEmptyState(true);
      updateStatus("Eroare");
      showFeedback(
        error.message || "A apărut o eroare la încărcarea datelor.",
        "error"
      );
    }
  }

  function initializeSearch() {
    if (!searchInput) return;

    searchInput.addEventListener("input", () => {
      updateView();
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        searchInput.value = "";
        updateView();
        searchInput.blur();
      }
    });
  }

  function initializeTableActions() {
    if (!tbody) return;

    tbody.addEventListener("click", async (event) => {
      const button = event.target.closest(".payment-toggle");
      if (!button) return;

      await handleToggleClick(button);
    });
  }

  try {
    await loadConfirmPaymentModal();
    initializeSearch();
    initializeTableActions();
    await loadPayments();
  } catch (error) {
    console.error("Eroare la inițializarea paginii:", error);
    showFeedback(
      error.message || "A apărut o eroare la inițializarea paginii.",
      "error"
    );
    updateStatus("Eroare");
    setEmptyState(true);
  }
});