(function () {
  "use strict";

  var config = window.SITE_CONFIG || {};

  function buildWhatsAppUrl(number, message) {
    var raw = String(number || "").trim();
    var isPlaceholder = raw.indexOf("[") !== -1;
    var target = isPlaceholder ? raw : raw.replace(/\D/g, "");
    var base = "https://wa.me/" + target;

    if (!message) {
      return base;
    }
    return base + "?text=" + encodeURIComponent(message);
  }

  /* ========================================================================
     1. Aplicação de SITE_CONFIG em textos, links e diferenciais
     ======================================================================== */
  function applyConfig() {
    var configNodes = document.querySelectorAll("[data-config]");
    configNodes.forEach(function (node) {
      var key = node.getAttribute("data-config");
      if (key && typeof config[key] === "string" && config[key].trim() !== "") {
        node.textContent = config[key];
      }
    });

    var waLinks = document.querySelectorAll("[data-whatsapp-link]");
    waLinks.forEach(function (link) {
      var customMsg = link.getAttribute("data-whatsapp-message");
      var msg = customMsg || config.whatsappMensagemPadrao || "";
      link.setAttribute("href", buildWhatsAppUrl(config.whatsappNumero, msg));
    });

    var parceriaBtn = document.getElementById("btn-parceria-wa");
    if (parceriaBtn) {
      parceriaBtn.setAttribute(
        "href",
        buildWhatsAppUrl(config.whatsappNumero, config.whatsappMensagemParceria || "")
      );
    }

    var emailLink = document.querySelector("[data-email-link]");
    if (emailLink && config.emailContato) {
      emailLink.setAttribute("href", "mailto:" + config.emailContato);
    }

    var instagramWrapper = document.querySelector("[data-instagram-wrapper]");
    var instagramLink = document.querySelector("[data-instagram-link]");
    if (instagramWrapper && instagramLink) {
      var url = String(config.instagramUrl || "").trim();
      if (url && url !== "[LINK_INSTAGRAM]") {
        instagramLink.setAttribute("href", url);
        instagramWrapper.hidden = false;
      } else {
        instagramWrapper.hidden = true;
      }
    }

    var benefitsContainer = document.getElementById("lista-diferenciais");
    if (benefitsContainer && Array.isArray(config.diferenciais) && config.diferenciais.length > 0) {
      benefitsContainer.innerHTML = "";
      config.diferenciais.forEach(function (item) {
        var article = document.createElement("article");
        article.className = "benefit-item";

        var iconWrap = document.createElement("div");
        iconWrap.className = "benefit-check";
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.innerHTML =
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

        var textWrap = document.createElement("div");
        var title = document.createElement("h3");
        title.textContent = item.titulo || "";
        var desc = document.createElement("p");
        desc.textContent = item.descricao || "";

        textWrap.appendChild(title);
        textWrap.appendChild(desc);
        article.appendChild(iconWrap);
        article.appendChild(textWrap);
        benefitsContainer.appendChild(article);
      });
    }

    var yearEl = document.getElementById("ano-atual");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ========================================================================
     2. Ferramenta 1 — Diagnóstico / Calculadora de Limpeza
     ======================================================================== */
  function initDiagnostico() {
    var form = document.getElementById("form-diagnostico");
    var resultBox = document.getElementById("diagnostico-resultado");
    var badgeEl = document.getElementById("diag-badge");
    var titleEl = document.getElementById("diag-titulo");
    var textEl = document.getElementById("diag-texto");
    var waBtn = document.getElementById("diag-whatsapp-btn");

    if (!form || !resultBox || !badgeEl || !titleEl || !textEl || !waBtn) {
      return;
    }

    var tempoLabels = {
      menos_6m: "Menos de 6 meses",
      "6_a_12m": "Entre 6 e 12 meses",
      mais_1a: "Mais de 1 ano",
      nao_lembro: "Não lembro"
    };

    function evaluate() {
      var tempoInput = form.querySelector('input[name="ultimaLimpeza"]:checked');
      var imovelInput = form.querySelector('input[name="tipoImovel"]:checked');
      var sinalInputs = form.querySelectorAll('input[name="sinais"]:checked');

      var tempo = tempoInput ? tempoInput.value : "menos_6m";
      var imovel = imovelInput ? imovelInput.value : "Residência";
      var sinais = [];
      sinalInputs.forEach(function (input) {
        sinais.push(input.value);
      });

      var status = "ok";
      var badge = "Em dia";
      var titulo = "Sua caixa parece estar dentro do prazo";
      var texto =
        "A recomendação padrão é higienizar a cada 6 meses. Como a última limpeza foi recente e você não marcou sinais de alteração, basta agendar a próxima revisão ao completar o semestre.";

      // Regras de decisão:
      // - Qualquer sinal de alteração OU mais de 1 ano OU não lembra => Vermelho (limpeza imediata)
      // - Entre 6 e 12 meses sem sinais => Amarelo (atenção: prazo vencido, agendar em breve)
      //   (Para Comércio/Escola ou Condomínio com >6 meses, reforça atenção/urgência sanitária)
      if (sinais.length > 0) {
        status = "urgent";
        badge = "Limpeza imediata";
        titulo = "Atenção: recomendamos higienização o quanto antes";
        texto =
          "Os sinais marcados (" +
          sinais.join(", ").toLowerCase() +
          ") indicam possível acúmulo de sedimentos, biofilme ou falha na vedação. Mesmo que a última limpeza tenha sido recente, o ideal é inspecionar e higienizar imediatamente.";
      } else if (tempo === "mais_1a" || tempo === "nao_lembro") {
        status = "urgent";
        badge = "Limpeza vencida";
        titulo = "Recomendação de limpeza imediata";
        texto =
          "O intervalo recomendado é de 6 meses. Após mais de 1 ano (ou sem registro da última limpeza), o fundo do reservatório acumula barro e limo que comprometem a qualidade da água em " +
          imovel.toLowerCase() +
          ".";
      } else if (tempo === "6_a_12m") {
        status = "warn";
        badge = "Atenção";
        titulo = "Prazo de 6 meses ultrapassado";
        texto =
          "A recomendação padrão é limpar a cada 6 meses" +
          (imovel !== "Residência"
            ? " — especialmente importante para " + imovel.toLowerCase() + " devido ao maior volume de uso"
            : "") +
          ". Vale programar a higienização nos próximos dias para evitar acúmulo de sujeira.";
      }

      resultBox.classList.remove("status-ok", "status-warn", "status-urgent");
      resultBox.classList.add("status-" + status);
      badgeEl.textContent = badge;
      titleEl.textContent = titulo;
      textEl.textContent = texto;

      if (status === "warn" || status === "urgent") {
        var linhas = [
          "Olá! Fiz o diagnóstico de limpeza no site e gostaria de um orçamento:",
          "- Status: " + badge,
          "- Última limpeza: " + (tempoLabels[tempo] || tempo),
          "- Tipo de imóvel: " + imovel,
          "- Sinais notados: " + (sinais.length > 0 ? sinais.join(", ") : "Nenhum")
        ];
        waBtn.setAttribute("href", buildWhatsAppUrl(config.whatsappNumero, linhas.join("\n")));
        waBtn.hidden = false;
      } else {
        waBtn.hidden = true;
      }
    }

    form.addEventListener("change", evaluate);
    evaluate();
  }

  /* ========================================================================
     3. Ferramenta 2 — Monte seu Pré-Orçamento Rápido
     ======================================================================== */
  function initPreOrcamento() {
    var form = document.getElementById("form-pre-orcamento");
    var bairroInput = document.getElementById("input-bairro");
    var previewEl = document.getElementById("quote-preview-text");
    var waBtn = document.getElementById("btn-pre-orcamento-wa");

    if (!form || !previewEl || !waBtn) {
      return;
    }

    function updateQuote() {
      var qtdInput = form.querySelector('input[name="qtdCaixas"]:checked');
      var capInput = form.querySelector('input[name="capacidade"]:checked');

      var qtd = qtdInput ? qtdInput.value : "1 caixa";
      var cap = capInput ? capInput.value : "1.000L";
      var bairro = bairroInput ? bairroInput.value.trim() : "";

      previewEl.textContent =
        qtd + " • " + cap + " • Bairro: " + (bairro || "a informar");

      var linhas = [
        "Olá! Gostaria de pedir um orçamento exato para limpeza de caixa d'água:",
        "- Quantidade: " + qtd,
        "- Capacidade aproximada: " + cap,
        "- Bairro: " + (bairro || "Não informado"),
        "- Região: " + (config.cidadeRegiao || "[CIDADE_E_REGIAO]")
      ];

      waBtn.setAttribute("href", buildWhatsAppUrl(config.whatsappNumero, linhas.join("\n")));
    }

    form.addEventListener("change", updateQuote);
    if (bairroInput) {
      bairroInput.addEventListener("input", updateQuote);
    }
    updateQuote();
  }

  /* ========================================================================
     4. Slider Interativo de Antes e Depois (Mouse, Toque e Teclado)
     ======================================================================== */
  function initBeforeAfterSliders() {
    var sliders = document.querySelectorAll("[data-ba-slider]");
    sliders.forEach(function (slider) {
      var range = slider.querySelector(".ba-range");
      if (!range) {
        return;
      }

      function syncPosition() {
        slider.style.setProperty("--position", range.value + "%");
      }

      range.addEventListener("input", syncPosition);
      range.addEventListener("change", syncPosition);
      syncPosition();
    });
  }

  /* ========================================================================
     5. FAQ em Accordion Acessível
     ======================================================================== */
  function initAccordion() {
    var accordion = document.querySelector("[data-accordion]");
    if (!accordion) {
      return;
    }

    var triggers = accordion.querySelectorAll(".accordion-trigger");

    triggers.forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var isExpanded = trigger.getAttribute("aria-expanded") === "true";
        var panelId = trigger.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;

        triggers.forEach(function (otherTrigger) {
          if (otherTrigger !== trigger) {
            otherTrigger.setAttribute("aria-expanded", "false");
            var otherPanelId = otherTrigger.getAttribute("aria-controls");
            var otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
            if (otherPanel) {
              otherPanel.classList.remove("is-open");
              otherPanel.setAttribute("aria-hidden", "true");
            }
          }
        });

        var nextOpen = !isExpanded;
        trigger.setAttribute("aria-expanded", String(nextOpen));
        if (panel) {
          panel.classList.toggle("is-open", nextOpen);
          panel.setAttribute("aria-hidden", String(!nextOpen));
        }
      });
    });
  }

  applyConfig();
  initDiagnostico();
  initPreOrcamento();
  initBeforeAfterSliders();
  initAccordion();
})();
