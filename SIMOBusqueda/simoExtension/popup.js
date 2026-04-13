document.getElementById("getCookie").addEventListener("click", async () => {

  const cookies = await chrome.cookies.getAll({
    domain: "simo.cnsc.gov.co"
  });

  const names = ["JSESSIONID", "BIGipServerSimo", "TS014ed07f"];

  const filtered = cookies
  .filter(c => names.includes(c.name))
  .map(c => `${c.name}=${c.value}`);

  const cookieString = filtered.join("; ");

  console.log("Cookie:", cookieString);

  // 🔥 enviar a tu backend
  await fetch("http://localhost:3000/set-cookie", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ cookie: cookieString })
  });

  alert("Cookie enviada al backend 🚀");
});
