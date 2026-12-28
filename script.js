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

    var emailWrapper = document.querySelector("[data-email-wrapper]");
    var emailLink = document.querySelector("[data-email-link]");
    if (emailWrapper && emailLink) {
      var email = String(config.emailContato || "").trim();
      if (email && email !== "[EMAIL_CONTATO]") {
        emailLink.setAttribute("href", "mailto:" + email);
        emailWrapper.hidden = false;
      } else {
        emailWrapper.hidden = true;
      }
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
     2. Ferramenta Unificada: Diagnóstico + Pré-Orçamento Rápido
        O resultado permanece oculto até o cliente responder e clicar no botão.
     ======================================================================== */
  function initFerramentaUnificada() {
    var form = document.getElementById("form-ferramenta");
    var resultPanel = document.getElementById("painel-resultado");
    var resultBox = document.getElementById("diagnostico-resultado");
    var badgeEl = document.getElementById("diag-badge");
    var titleEl = document.getElementById("diag-titulo");
    var textEl = document.getElementById("diag-texto");
    var previewEl = document.getElementById("quote-preview-text");
    var bairroInput = document.getElementById("input-bairro");
    var errorEl = document.getElementById("erro-ultima-limpeza");
    var submitBtn = document.getElementById("btn-calcular");
    var waBtn = document.getElementById("btn-ferramenta-wa");
    var waLabel = document.getElementById("btn-ferramenta-label");

    if (!form || !resultPanel || !resultBox || !badgeEl || !titleEl || !textEl || !previewEl || !waBtn || !waLabel) {
      return;
    }

    var hasCalculated = false;

    var tempoLabels = {
      menos_6m: "Menos de 6 meses",
      "6_a_12m": "Entre 6 e 12 meses",
      mais_1a: "Mais de 1 ano",
      nao_lembro: "Não lembro"
    };

    var imovelTextoEm = {
      "Residência": "residências",
      "Comércio/Escola": "comércios e escolas",
      "Condomínio": "condomínios"
    };

    function renderResult() {
      var tempoInput = form.querySelector('input[name="ultimaLimpeza"]:checked');
      if (!tempoInput) {
        if (errorEl) {
          errorEl.hidden = false;
        }
        var firstRadio = form.querySelector('input[name="ultimaLimpeza"]');
        if (firstRadio) {
          firstRadio.focus();
        }
        return false;
      }

      if (errorEl) {
        errorEl.hidden = true;
      }

      var imovelInput = form.querySelector('input[name="tipoImovel"]:checked');
      var qtdInput = form.querySelector('input[name="qtdCaixas"]:checked');
      var capInput = form.querySelector('input[name="capacidade"]:checked');
      var sinalInputs = form.querySelectorAll('input[name="sinais"]:checked');

      var tempo = tempoInput.value;
      var imovel = imovelInput ? imovelInput.value : "Residência";
      var qtd = qtdInput ? qtdInput.value : "1 caixa";
      var cap = capInput ? capInput.value : "1.000L";
      var bairro = bairroInput ? bairroInput.value.trim() : "";

      var sinais = [];
      var precisaManutencao = false;
      sinalInputs.forEach(function (input) {
        sinais.push(input.value);
        if (input.getAttribute("data-manutencao") === "true") {
          precisaManutencao = true;
        }
      });

      var status = "ok";
      var badge = "Em dia";
      var titulo = "Sua caixa parece estar dentro do prazo";
      var texto =
        "A recomendação padrão é higienizar a cada 6 meses. Como a última limpeza foi recente e você não marcou sinais de alteração, basta programar a próxima revisão ao completar o semestre.";

      if (sinais.length > 0) {
        status = "urgent";
        badge = precisaManutencao ? "Limpeza + Manutenção" : "Limpeza imediata";
        titulo = precisaManutencao
          ? "Atenção: recomendamos inspeção, manutenção e higienização"
          : "Atenção: recomendamos higienização o quanto antes";
        var listaSinais = sinais.join(", ").toLowerCase();
        texto =
          (sinais.length === 1
            ? "O sinal marcado (" + listaSinais + ") indica "
            : "Os sinais marcados (" + listaSinais + ") indicam ") +
          (precisaManutencao
            ? "necessidade de reparo (como troca de boia, vedação ou correção de vazamento) junto com a higienização. Também fazemos a manutenção completa da sua caixa d'água."
            : "possível acúmulo de sedimentos, lodo ou falha na vedação. O ideal é inspecionar e higienizar imediatamente.");
      } else if (tempo === "mais_1a" || tempo === "nao_lembro") {
        status = "urgent";
        badge = "Limpeza vencida";
        titulo = "Recomendação de limpeza imediata";
        texto =
          "O intervalo recomendado é de 6 meses. Após mais de 1 ano (ou sem registro da última limpeza), o reservatório acumula barro e limo que comprometem a qualidade da água em " +
          (imovelTextoEm[imovel] || imovel.toLowerCase()) +
          ".";
      } else if (tempo === "6_a_12m") {
        status = "warn";
        badge = "Atenção";
        titulo = "Prazo de 6 meses ultrapassado";
        texto =
          "A recomendação padrão é limpar a cada 6 meses" +
          (imovel !== "Residência"
            ? " — cuidado ainda mais importante para " + (imovelTextoEm[imovel] || imovel.toLowerCase()) + " devido ao maior volume de uso"
            : "") +
          ". Vale programar a higienização nos próximos dias para manter a água limpa.";
      }

      resultBox.classList.remove("status-ok", "status-warn", "status-urgent");
      resultBox.classList.add("status-" + status);
      badgeEl.textContent = badge;
      titleEl.textContent = titulo;
      textEl.textContent = texto;

      previewEl.textContent =
        imovel +
        " • " +
        qtd +
        " • " +
        cap +
        (precisaManutencao ? " • Com manutenção" : "") +
        " • Bairro: " +
        (bairro || "a informar");

      waLabel.textContent =
        status === "ok"
          ? "Agendar revisão ou pedir orçamento"
          : precisaManutencao
            ? "Pedir orçamento de limpeza e manutenção"
            : "Enviar diagnóstico e pedir orçamento";

      var linhas = [
        "Olá, " + (config.responsavel || "Felipe") + "! Fiz o diagnóstico no site do " + (config.nome || "Pronto-Socorro das Caixas") + " e gostaria de um orçamento:",
        "- Status: " + badge,
        "- Última limpeza: " + (tempoLabels[tempo] || tempo),
        "- Tipo de imóvel: " + imovel,
        "- Quantidade: " + qtd,
        "- Capacidade aproximada: " + cap,
        "- Sinais/problemas: " + (sinais.length > 0 ? sinais.join(", ") : "Nenhum"),
        "- Bairro: " + (bairro || "Não informado"),
        "- Região: " + (config.cidadeRegiao || "Sorocaba e Região")
      ];

      waBtn.setAttribute("href", buildWhatsAppUrl(config.whatsappNumero, linhas.join("\n")));
      resultPanel.hidden = false;

      if (submitBtn) {
        submitBtn.textContent = "Atualizar resultado";
      }

      return true;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var ok = renderResult();
      if (ok) {
        hasCalculated = true;
        resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    form.addEventListener("change", function () {
      if (errorEl && form.querySelector('input[name="ultimaLimpeza"]:checked')) {
        errorEl.hidden = true;
      }
      if (hasCalculated) {
        renderResult();
      }
    });

    if (bairroInput) {
      bairroInput.addEventListener("input", function () {
        if (hasCalculated) {
          renderResult();
        }
      });
    }
  }

  /* ========================================================================
     3. Slider Interativo de Antes e Depois (Mouse, Toque e Teclado)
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
     4. FAQ em Accordion Acessível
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
  initFerramentaUnificada();
  initBeforeAfterSliders();
  initAccordion();
})();
