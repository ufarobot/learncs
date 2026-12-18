const serializeOrderForm = (data, {
  page,
  clientId,
  audience,
  leadId,
  attribution,
}) => {
  const contactMethods = data
    .getAll("contactMethod")
    .map((value) => String(value).trim())
    .filter(Boolean);
  const contactMethod = contactMethods.join(", ");

  return {
    name: String(data.get("name") || "").trim(),
    contact: String(data.get("contact") || "").trim(),
    contactMethod,
    contactMethods,
    page,
    comment: contactMethod ? `Удобные способы связи: ${contactMethod}` : "",
    clientId,
    audience,
    leadId,
    ...attribution,
  };
};

const needsPhone = (methods) => methods.some(method => ["SMS", "WhatsApp", "звонок по телефону"].includes(method));

// Each selected method needs a usable contact, but one phone can cover several.
const orderContactError = (contact, methods) => {
  const phone = /(?:^|[\s,;(])\+?(?:\d[\s().–-]*){6,14}\d(?=[\s,;)]|$)/.test(contact);
  const email = /(?:^|[\s,;])[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+(?=[\s,;]|$)/.test(contact);
  if (methods.includes("Электронная почта") && !email) return "Укажите адрес электронной почты.";
  if (phone) return "";
  if (needsPhone(methods)) {
    return "Для выбранного способа связи укажите номер телефона.";
  }
  if (methods.includes("Telegram") && !/(?:^|[\s,;])(?:@|(?:https?:\/\/)?(?:t\.me|telegram\.me)\/)[\w]+/i.test(contact)) {
    return "Укажите @имя в Telegram, ссылку на профиль или номер телефона.";
  }
  if (methods.includes("MAX") && !/(?:^|[\s,;])(?:https?:\/\/)?max\.ru\/u\/[\w-]+/i.test(contact)) {
    return "Укажите номер телефона или ссылку на профиль в MAX.";
  }
  return "";
};

(() => {
  const METRIKA_COUNTER_ID = 109571501;

  const path = window.location.pathname;
  const forms = document.querySelectorAll("[data-order-form]");
  const landing = forms.length > 0;
  const audience = landing ? "prospect"
    : /^\/(students|software|game)(\/|$)/.test(path) ? "student" : "content";

  // Tracking is optional. A blocked or broken tag must never prevent an application.
  const track = (method, ...args) => {
    try {
      if (typeof window.ym === "function") window.ym(METRIKA_COUNTER_ID, method, ...args);
    } catch { /* The form still works without Metrika. */ }
  };
  window.learncsReachGoal = (goal, params = {}) => {
    if (goal) track("reachGoal", goal, { audience, path, ...params });
  };
  track("params", { page_audience: audience, page_path: path });
  if (landing) window.learncsReachGoal("lead-view");

  // Keep the most recent tagged entrance when the family reads a rating or article first.
  const attribution = () => {
    const query = new URLSearchParams(location.search);
    const tags = {};
    for (const key of ["source", "medium", "campaign", "content", "term"]) {
      const value = (query.get("utm_" + key) || "").trim().slice(0, 256);
      tags["utm" + key[0].toUpperCase() + key.slice(1)] = value.startsWith("=") ? "" : value;
    }
    const tagged = Object.values(tags).some(Boolean);
    let referrer;
    try {
      if (document.referrer) referrer = new URL(document.referrer);
    } catch { /* Treat an invalid referrer as a direct visit. */ }
    const external = referrer && referrer.origin !== location.origin;
    const current = { ...tags, referrer: referrer?.origin || "" };
    const storageKey = "learncs.entry";
    try {
      if (tagged || external || query.has("yclid")) {
        sessionStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), data: current }));
      } else {
        const previous = JSON.parse(sessionStorage.getItem(storageKey));
        if (previous?.data && Date.now() - previous.at < 30 * 60 * 1000) {
          for (const key of Object.keys(current)) {
            if (typeof previous.data[key] === "string") current[key] = previous.data[key];
          }
        }
      }
    } catch { /* Storage may be disabled. */ }
    return current;
  };
  const entry = attribution();
  const clientID = () => new Promise((resolve) => {
    if (typeof window.ym !== "function") return resolve("");
    const timeout = setTimeout(() => resolve(""), 1500);
    track("getClientID", id => {
      clearTimeout(timeout);
      resolve(String(id || ""));
    });
  });

  const isOrderLink = (link) => link.hash === "#order" && link.origin === location.origin;

  const isChatLink = (link) => {
    const host = link.hostname.replace(/^www\./, "");
    return host === "t.me" || host === "max.ru";
  };

  const isSamePageHashLink = (link) => {
    if (link.hash !== "#order") return false;
    return link.origin === window.location.origin && link.pathname === window.location.pathname;
  };

  const scrollToTarget = (selector, initialBehavior = "smooth") => {
    const target = document.querySelector(selector);
    if (!target) return;

    const header = document.querySelector("[data-header]");
    const headerOffset = header ? header.getBoundingClientRect().height + 16 : 82;
    // Keep the form in view as media above it loads, until the visitor takes over.
    const positioning = new AbortController();
    if (selector === "#order") {
      const stop = () => positioning.abort();
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
        window.addEventListener(type, stop, { passive: true, signal: positioning.signal });
      }
      window.setTimeout(stop, 6500);
    }
    const scroll = (behavior = "smooth") => {
      if (positioning.signal.aborted || (selector === "#order" && target.contains(document.activeElement))) return;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top, behavior });
    };
    const targetTop = target.getBoundingClientRect().top + window.scrollY;
    const imagesBeforeTarget = Array.from(document.querySelectorAll("img")).filter((image) => {
      return image.getBoundingClientRect().top + window.scrollY < targetTop;
    });

    scroll(initialBehavior);
    imagesBeforeTarget.forEach((image) => {
      if (!image.complete) {
        image.addEventListener("load", () => scroll("auto"), { once: true });
      }
    });
    [350, 900, 1600, 2600, 4200, 6200].forEach((delay) => {
      window.setTimeout(() => scroll("auto"), delay);
    });
  };

  const scrollToOrder = () => scrollToTarget("#order");

  if (window.location.hash === "#faq") {
    scrollToTarget("#faq", "auto");
  } else if (window.location.hash === "#order") {
    scrollToTarget("#order", "instant");
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement)) return;

    const source = link.dataset.metrikaSource || "";
    if (isOrderLink(link)) {
      window.learncsReachGoal("lead-cta", { source });
      window.learncsReachGoal("ym-open-leadform", { source });
      if (isSamePageHashLink(link)) {
        event.preventDefault();
        scrollToOrder();
      }
    } else if (isChatLink(link) && link.closest("[data-order-form]")) {
      const params = { source: "order-form", messenger: link.hostname };
      window.learncsReachGoal("lead-messenger-open", params);
      window.learncsReachGoal("ym-open-chat", params);
    }
  });

  forms.forEach((form) => {
    const fields = form.querySelector("[data-form-fields]");
    const status = form.querySelector("[data-form-status]");
    const submit = form.querySelector('button[type="submit"]');

    if (!fields || !status || !submit) return;

    const submitLabel = submit.textContent;

    form.querySelectorAll("[data-required-choice-group]").forEach((group) => {
      const choices = Array.from(group.querySelectorAll('input[type="checkbox"]'));
      const validationTarget = choices[0];
      const validationMessage = group.dataset.validationMessage || "";

      if (!validationTarget || !validationMessage) return;

      const contact = form.querySelector('input[name="contact"]');
      const hint = contact && document.getElementById(contact.getAttribute("aria-describedby"));
      const defaultHint = hint?.textContent;
      const updateValidity = () => {
        const selected = choices.filter(choice => choice.checked).map(choice => choice.value);
        validationTarget.setCustomValidity(selected.length ? "" : validationMessage);
        if (!contact || validationTarget.name !== "contactMethod") return;
        const value = contact.value.trim();
        contact.setCustomValidity(value ? orderContactError(value, selected) : "");
        const phone = needsPhone(selected);
        const email = selected.includes("Электронная почта");
        const mailOnly = email && selected.length === 1;
        contact.inputMode = mailOnly ? "email" : phone && !email ? "tel" : "text";
        if (!hint) return;
        let message = defaultHint;
        if (mailOnly) message = "Укажите адрес электронной почты.";
        else if (phone) message = email ? "Укажите телефон и почту через запятую." : "Укажите номер телефона.";
        else if (email) message = "Укажите почту и контакт в мессенджере через запятую.";
        else if (selected.length > 1) message = "Укажите общий номер телефона или ссылки на оба профиля.";
        else if (selected[0] === "Telegram") message = "Укажите @имя в Telegram, ссылку на профиль или телефон.";
        else if (selected[0] === "MAX") message = "Укажите телефон или ссылку на профиль в MAX.";
        if (hint.textContent !== message) hint.textContent = message;
      };

      contact?.addEventListener("input", updateValidity);
      choices.forEach((choice) => choice.addEventListener("change", updateValidity));
      form.addEventListener("reset", () => queueMicrotask(updateValidity));
      updateValidity();
    });

    let started = false;
    let pending = false;
    let saved = false;
    let leadId;
    const start = () => {
      if (started) return;
      started = true;
      window.learncsReachGoal("lead-form-start", { source: "order-form" });
    };
    fields.addEventListener("input", event => {
      if (["name", "contact", "contactMethod"].includes(event.target.name)) start();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (pending || saved || !form.reportValidity()) return;
      pending = true;
      start();
      const data = new FormData(form);
      leadId ||= window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(16).slice(2);
      const payload = serializeOrderForm(data, {
        page: location.origin + location.pathname + (location.hash === "#order" ? "#order" : ""),
        audience,
        leadId,
        attribution: entry,
      });

      status.hidden = false;
      status.textContent = "Отправляем заявку...";
      status.className = "order-form-status is-pending";
      submit.disabled = true;
      submit.textContent = "Отправляем...";

      try {
        payload.clientId = await clientID();
        const options = {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: JSON.stringify(payload),
        };
        // The handler locks the sheet and returns the original leadId on duplicates.
        // Retry only transport failures, reusing the exact same body and leadId.
        const request = async () => {
          const response = await fetch(form.dataset.endpoint, options);
          if (!response.ok) throw new Error("Request failed");
          return response.json();
        };
        const result = await request().catch(async error => {
          if (error.name !== "TypeError") throw error;
          await new Promise(resolve => setTimeout(resolve, 750));
          return request();
        });
        if (result?.ok !== true || result.leadId !== leadId) {
          throw new Error("Unconfirmed application");
        }

        saved = true;
        form.reset();
        form.classList.add("is-sent");
        status.textContent = form.dataset.successText;
        status.className = "order-form-status is-success";

        // Both existing reports describe the same confirmed lead. Never sum them.
        window.learncsReachGoal("lead-submit-success", { source: "order-form", lead_id: leadId });
        window.learncsReachGoal("ym-submit-leadform", { source: "order-form", lead_id: leadId });
      } catch (error) {
        status.textContent = error.name === "TypeError"
          ? "Не получили подтверждение. Заявка могла сохраниться. Попробуйте ещё раз, не обновляя страницу, или напишите мне напрямую."
          : form.dataset.errorText;
        status.className = "order-form-status is-error";
      } finally {
        pending = false;
        submit.disabled = saved;
        submit.textContent = submitLabel;
      }
    });
  });
})();

(() => {
  const header = document.querySelector("[data-header]");
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");

  if (!header || !nav || !toggle) return;

  const setOpen = (isOpen) => {
    header.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("nav-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
  };

  toggle.addEventListener("click", () => {
    setOpen(!header.classList.contains("is-open"));
  });

  nav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      setOpen(false);
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
    }
  });
})();
