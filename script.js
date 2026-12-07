(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ipInput = $("ipInput");
  const cidrInput = $("cidrInput");
  const prefixSelect = $("prefixSelect");
  const toast = $("toast");
  let toastTimer;

  // Populate the prefix selector once, keeping the range and dropdown in sync.
  for (let prefix = 0; prefix <= 32; prefix++) {
    const option = document.createElement("option");
    option.value = String(prefix);
    option.textContent = `/${prefix}`;
    prefixSelect.append(option);
  }

  function parseIPv4(value) {
    const parts = value.trim().split(".");
    if (parts.length !== 4 || parts.some(part => !/^(0|[1-9]\d{0,2})$/.test(part))) {
      throw new Error("Enter a valid IPv4 address using four numbers from 0 to 255 (for example, 192.168.1.10).");
    }
    const octets = parts.map(Number);
    if (octets.some(n => n > 255)) {
      throw new Error("Each IPv4 octet must be between 0 and 255.");
    }
    return octets;
  }

  function toUint32(octets) {
    return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
  }

  function fromUint32(value) {
    return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join(".");
  }

  function binaryOctets(value, prefix) {
    return value.split(".").map((octet, index) => {
      const bits = Number(octet).toString(2).padStart(8, "0");
      const start = index * 8;
      return `<div class="octet">${[...bits].map((bit, bitIndex) =>
        `<span class="bit ${start + bitIndex < prefix ? "network" : "host"}">${bit}</span>`
      ).join("")}</div>`;
    }).join("");
  }

  function classify(ip) {
    const [a, b] = ip;
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return "Private address";
    if (a === 127) return "Loopback range";
    if (a === 169 && b === 254) return "Link-local range";
    if (a >= 224 && a <= 239) return "Multicast range";
    if (a === 0) return "This network";
    if (a === 255) return "Reserved / limited broadcast";
    return "Public address";
  }

  function calculate() {
    try {
      const ipOctets = parseIPv4(ipInput.value);
      const prefix = Number(cidrInput.value);
      const ip = toUint32(ipOctets);
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const network = (ip & mask) >>> 0;
      const broadcast = (network | (~mask >>> 0)) >>> 0;
      const total = 2 ** (32 - prefix);
      let first = network;
      let last = broadcast;
      let usable = total;

      // RFC 3021 point-to-point /31 and single-address /32 conventions.
      if (prefix <= 30) { first = network + 1; last = broadcast - 1; usable = Math.max(total - 2, 0); }
      else if (prefix === 31) { first = network; last = broadcast; usable = 2; }
      else { first = network; last = network; usable = 1; }

      const maskText = fromUint32(mask);
      const networkText = fromUint32(network);
      const broadcastText = fromUint32(broadcast);
      const firstText = fromUint32(first);
      const lastText = fromUint32(last);
      const totalText = total.toLocaleString("en-US");

      $("networkAddress").textContent = networkText;
      $("broadcastAddress").textContent = broadcastText;
      $("subnetMask").textContent = maskText;
      $("usableHosts").textContent = usable.toLocaleString("en-US");
      $("firstHost").textContent = firstText;
      $("lastHost").textContent = lastText;
      $("wildcardText").textContent = `Wildcard: ${fromUint32((~mask) >>> 0)}`;
      $("hostCountNote").textContent = prefix <= 30 ? `${totalText} total addresses · 2 reserved` : `${totalText} ${prefix === 31 ? "point-to-point addresses" : "single address"}`;
      $("cidrSummary").textContent = `${networkText}/${prefix}`;
      $("rangeStart").textContent = networkText;
      $("rangeEnd").textContent = broadcastText;
      $("rangeDescription").textContent = `${usable.toLocaleString("en-US")} ${usable === 1 ? "usable address" : "addresses available"}${prefix === 31 ? " for a point-to-point link" : prefix === 32 ? " (single host route)" : " for devices"}`;
      $("addressClass").textContent = `${classify(ipOctets)}${ipOctets[0] >= 1 && ipOctets[0] <= 126 ? " · Class A" : ipOctets[0] >= 128 && ipOctets[0] <= 191 ? " · Class B" : ipOctets[0] >= 192 && ipOctets[0] <= 223 ? " · Class C" : ""}`;

      $("binaryIpDecimal").textContent = ipInput.value.trim();
      $("binaryMaskDecimal").textContent = maskText;
      $("binaryIp").innerHTML = binaryOctets(ipInput.value.trim(), prefix);
      $("binaryMask").innerHTML = binaryOctets(maskText, prefix);
      $("bitCount").textContent = `${prefix} network · ${32 - prefix} host`;
      $("networkBits").textContent = prefix;
      $("hostBits").textContent = 32 - prefix;
      $("totalAddresses").textContent = totalText;
      $("insightTitle").textContent = `What does /${prefix} mean?`;
      $("insightText").textContent = prefix === 32
        ? "All 32 bits identify one exact IP address. This is commonly used for a host route."
        : prefix === 31
          ? "31 bits identify the network portion and one bit distinguishes the two endpoints. This is commonly used for point-to-point links."
          : `The first ${prefix} bit${prefix === 1 ? "" : "s"} identify the network. The remaining ${32 - prefix} bit${32 - prefix === 1 ? "" : "s"} identify addresses within it.`;
      $("errorMessage").hidden = true;
      ipInput.setAttribute("aria-invalid", "false");
      updatePresetState(prefix);
    } catch (error) {
      $("errorMessage").textContent = error.message;
      $("errorMessage").hidden = false;
      ipInput.setAttribute("aria-invalid", "true");
    }
  }

  function updatePresetState(prefix) {
    document.querySelectorAll("[data-prefix]").forEach(button => {
      button.classList.toggle("selected", Number(button.dataset.prefix) === prefix);
    });
  }

  function setPrefix(value) {
    const prefix = Math.max(0, Math.min(32, Number(value)));
    cidrInput.value = String(prefix);
    prefixSelect.value = String(prefix);
    $("prefixValue").textContent = `/${prefix}`;
    calculate();
  }

  ipInput.addEventListener("input", calculate);
  cidrInput.addEventListener("input", () => setPrefix(cidrInput.value));
  prefixSelect.addEventListener("change", () => setPrefix(prefixSelect.value));
  document.querySelectorAll("[data-prefix]").forEach(button => button.addEventListener("click", () => setPrefix(button.dataset.prefix)));
  document.querySelectorAll("[data-example]").forEach(button => button.addEventListener("click", () => {
    ipInput.value = button.dataset.example;
    calculate();
  }));

  document.querySelectorAll("[data-copy]").forEach(button => button.addEventListener("click", async () => {
    const value = $(button.dataset.copy).textContent;
    try {
      await navigator.clipboard.writeText(value);
      showToast(`Copied ${value}`);
    } catch {
      const helper = document.createElement("textarea");
      helper.value = value; document.body.append(helper); helper.select();
      document.execCommand("copy"); helper.remove();
      showToast(`Copied ${value}`);
    }
  }));

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  const themeToggle = $("themeToggle");
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    $("themeIcon").textContent = dark ? "☾" : "☼";
    $("themeLabel").textContent = dark ? "Dark mode" : "Light mode";
    themeToggle.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
    try { localStorage.setItem("subnetly-theme", theme); } catch { /* Storage may be unavailable in private browsing. */ }
  }
  let savedTheme = "light";
  try { savedTheme = localStorage.getItem("subnetly-theme") || "light"; } catch { /* Use light theme by default. */ }
  setTheme(savedTheme);
  themeToggle.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  $("year").textContent = new Date().getFullYear();
  prefixSelect.value = cidrInput.value;
  $("prefixValue").textContent = `/${cidrInput.value}`;
  calculate();
})();