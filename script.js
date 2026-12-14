
/* ÉPHÉMÈRE — JavaScript */
"use strict";

const contacts = [
  {
    id: "alex",
    name: "Alex",
    initial: "A",
    color: "linear-gradient(135deg,#f4c5a6,#d889a9)",
    presence: "En ligne",
    messages: [
      {
        id: "a1",
        from: "theirs",
        text: "Salut Camille ! Tu as passé une bonne journée ?",
        sentAt: Date.now() - 260000,
        readAt: null,
        expiresAt: null,
        deleted: false,
        reminderSent: false
      },
      {
        id: "a2",
        from: "mine",
        text: "Oui, plutôt bien. Et toi ?",
        sentAt: Date.now() - 230000,
        readAt: Date.now() - 220000,
        expiresAt: Date.now() - 210000,
        deleted: true,
        reminderSent: false
      },
      {
        id: "a3",
        from: "theirs",
        text: "Ça va aussi, merci 🙂",
        sentAt: Date.now() - 200000,
        readAt: null,
        expiresAt: null,
        deleted: false,
        reminderSent: false
      }
    ]
  },
  {
    id: "maya",
    name: "Maya",
    initial: "M",
    color: "linear-gradient(135deg,#a7c8f7,#8b9cff)",
    presence: "En ligne",
    messages: []
  },
  {
    id: "noah",
    name: "Noah",
    initial: "N",
    color: "linear-gradient(135deg,#a5dfbd,#e6d58c)",
    presence: "Absent",
    messages: []
  }
];

const $ = id => document.getElementById(id);

let activeId = "alex";
let expirySeconds = 10;
let doNotDisturb = false;

function activeContact() {
  return contacts.find(contact => contact.id === activeId);
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

// AFFICHAGE DES CONTACTS

function renderContacts() {
  const list = $("contactList");
  list.replaceChildren();

  contacts.forEach(contact => {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      `contact${contact.id === activeId ? " active" : ""}`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.style.background = contact.color;
    avatar.textContent = contact.initial;

    const meta = document.createElement("div");
    meta.className = "contact-meta";

    const name = document.createElement("strong");
    name.textContent = contact.name;

    const preview = document.createElement("small");

    const lastMessage = [...contact.messages]
      .reverse()
      .find(message => !message.deleted);

    preview.textContent = lastMessage
      ? lastMessage.text
      : "Démarrer une discussion";

    meta.append(name, preview);

    const status = document.createElement("span");
    status.className = "contact-status";
    status.textContent =
      contact.presence === "En ligne" ? "●" : "";

    button.append(avatar, meta, status);

    button.addEventListener("click", () => {
      openConversation(contact.id);
    });

    list.append(button);
  });
}

// STATUT ET PROFIL

function getVisibleStatus() {
  return doNotDisturb
    ? "En ligne · ne veut pas discuter"
    : activeContact().presence;
}

function renderHeader() {
  const contact = activeContact();

  $("chatName").textContent = contact.name;
  $("chatAvatar").textContent = contact.initial;
  $("chatAvatar").style.background = contact.color;

  $("chatPresence").textContent = getVisibleStatus();
  $("chatPresence").style.color =
    doNotDisturb ? "#ffd0b3" : "";
}

function updatePresence() {
  $("myPresence").textContent = doNotDisturb
    ? "En ligne · ne veut pas discuter"
    : "En ligne";

  $("quietNote").textContent = doNotDisturb
    ? "Vos amis voient que vous êtes en ligne, mais que vous ne souhaitez pas discuter."
    : "Vous êtes disponible pour discuter.";

  $("quietNote").classList.toggle("active", doNotDisturb);

  $("chatPresence").textContent = getVisibleStatus();
  $("chatPresence").style.color =
    doNotDisturb ? "#ffd0b3" : "";
}

// STATUT DES MESSAGES

function messageStatus(message) {
  if (message.from === "mine") {
    return message.readAt ? "Lu" : "Envoyé";
  }

  return message.readAt ? "Lu" : "Reçu";
}

// AFFICHAGE DES MESSAGES

function renderMessages() {
  const container = $("messages");
  const contact = activeContact();

  container.replaceChildren();

  const visibleMessages = contact.messages.filter(
    message => !message.deleted
  );

  if (visibleMessages.length === 0) {
    const empty = document.createElement("div");

    empty.className = "empty-state";

    empty.innerHTML = `
      <div class="empty-icon">✧</div>
      <strong>Un espace pour parler librement</strong>
      <p>Envoyez le premier message.
      Il disparaîtra automatiquement après sa lecture.</p>
    `;

    container.append(empty);
    return;
  }

  const divider = document.createElement("div");
  divider.className = "date-divider";
  divider.textContent = "AUJOURD’HUI";

  container.append(divider);

  visibleMessages.forEach(message => {
    const row = document.createElement("div");

    row.className =
      `message-row ${message.from === "mine" ? "mine" : "theirs"}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "message-meta";

    let details =
      `${formatTime(message.sentAt)} · ${messageStatus(message)}`;

    if (message.readAt && message.expiresAt) {
      const remaining = Math.max(
        0,
        Math.ceil((message.expiresAt - Date.now()) / 1000)
      );

      details += ` · ${remaining} s`;
    }

    meta.textContent = details;

    row.append(bubble, meta);
    container.append(row);
  });

  container.scrollTop = container.scrollHeight;
}

// RAFRAÎCHISSEMENT GLOBAL

function renderAll() {
  renderContacts();
  renderHeader();
  updatePresence();
  renderMessages();
}

// NOTIFICATIONS

function showSystem(text) {
  const notice = document.createElement("div");

  notice.className = "system-message";
  notice.textContent = text;

  $("messages").append(notice);
  $("messages").scrollTop = $("messages").scrollHeight;
}

// OUVERTURE ET LECTURE

function markIncomingMessagesAsRead(contact) {
  const now = Date.now();
  let changed = false;

  contact.messages.forEach(message => {
    if (
      message.from === "theirs" &&
      !message.deleted &&
      !message.readAt
    ) {
      message.readAt = now;

      message.expiresAt =
        now + expirySeconds * 1000;

      changed = true;
    }
  });

  if (changed) {
    renderMessages();
  }
}

function openConversation(contactId) {
  activeId = contactId;

  renderAll();

  markIncomingMessagesAsRead(activeContact());

  renderContacts();
}

// ENVOI DES MESSAGES

function sendMessage(text) {
  if (doNotDisturb) {
    showSystem(
      "Vous êtes en mode « En ligne, ne veut pas discuter ». Désactivez ce statut pour envoyer un message."
    );

    return;
  }

  const message = {
    id: `m${Date.now()}${Math.random()}`,
    from: "mine",
    text: text,
    sentAt: Date.now(),
    readAt: null,
    expiresAt: null,
    deleted: false,
    reminderSent: false
  };

  const contact = activeContact();

  contact.messages.push(message);

  renderAll();

  /*
    SIMULATION :
    Le destinataire ouvre le message après 5 secondes.

    Dans une vraie application, cette confirmation
    viendra du serveur et du téléphone distant.
  */

  window.setTimeout(() => {
    if (message.deleted || message.readAt) {
      return;
    }

    message.readAt = Date.now();

    message.expiresAt =
      message.readAt + expirySeconds * 1000;

    if (contact.id === activeId) {
      renderMessages();
    }

    renderContacts();

  }, 5000);
}

// GESTION DES DÉLAIS ET RAPPELS

function processTimers() {
  const now = Date.now();

  let needsRefresh = false;

  const notifications = [];

  contacts.forEach(contact => {
    contact.messages.forEach(message => {

      // RAPPEL APRÈS 1 MINUTE 50 SECONDES

      if (
        !message.reminderSent &&
        now - message.sentAt >= 110000
      ) {
        message.reminderSent = true;
        needsRefresh = true;

        const label = message.readAt
          ? "Lu et ignoré"
          : "Vu et ignoré";

        notifications.push({
          contactId: contact.id,
          text: `${label} — aucun retour depuis 1 min 50 s.`
        });
      }

      // SUPPRESSION AUTOMATIQUE

      if (
        !message.deleted &&
        message.readAt &&
        message.expiresAt &&
        now >= message.expiresAt
      ) {
        message.deleted = true;
        needsRefresh = true;
      }

    });
  });

  notifications.forEach(notification => {
    if (notification.contactId === activeId) {
      showSystem(notification.text);
    }
  });

  if (needsRefresh) {
    renderContacts();
    renderMessages();
  } else {
    updateCountdownLabels();
  }
}

// ACTUALISATION DU COMPTE À REBOURS

function updateCountdownLabels() {
  const contact = activeContact();

  const rows = [
    ...$("messages").querySelectorAll(".message-row")
  ];

  const messages = contact.messages.filter(
    message => !message.deleted
  );

  rows.forEach((row, index) => {
    const message = messages[index];

    if (!message || !message.readAt || !message.expiresAt) {
      return;
    }

    const meta = row.querySelector(".message-meta");

    if (!meta) return;

    const remaining = Math.max(
      0,
      Math.ceil((message.expiresAt - Date.now()) / 1000)
    );

    meta.textContent =
      `${formatTime(message.sentAt)} · ${messageStatus(message)} · ${remaining} s`;
  });
}

// ÉVÉNEMENTS DU FORMULAIRE

$("messageForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("messageInput");
  const value = input.value.trim();

  if (!value) return;

  sendMessage(value);

  input.value = "";
  input.focus();
});

// CHOIX DU DÉLAI D'EFFACEMENT

$("expirySelect").addEventListener("change", event => {
  expirySeconds = Number(event.target.value);

  if (![10, 30, 60, 120].includes(expirySeconds)) {
    expirySeconds = 10;
  }
});

// MODE INDISPONIBLE

$("doNotDisturb").addEventListener("change", event => {
  doNotDisturb = event.target.checked;

  renderHeader();
  updatePresence();
});

// INFORMATIONS ET PARAMÈTRES

$("infoBtn").addEventListener("click", () => {
  $("infoDialog").showModal();
});

$("settingsBtn").addEventListener("click", () => {
  $("infoDialog").showModal();
});

// NOUVELLE DISCUSSION

$("newChatBtn").addEventListener("click", () => {
  const choices = $("newContactChoices");

  choices.replaceChildren();

  contacts
    .filter(contact => contact.id !== activeId)
    .forEach(contact => {

      const button = document.createElement("button");

      button.type = "button";
      button.textContent =
        `${contact.initial}  ${contact.name}`;

      button.addEventListener("click", () => {
        $("newChatDialog").close();

        openConversation(contact.id);
      });

      choices.append(button);
    });

  $("newChatDialog").showModal();
});

// FERMETURE DES FENÊTRES

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    button.closest("dialog").close();
  });
});

// INITIALISATION

renderAll();

// La conversation initiale est considérée comme ouverte.
markIncomingMessagesAsRead(activeContact());

// Vérification des délais chaque seconde.
window.setInterval(processTimers, 1000);
