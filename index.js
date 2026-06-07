import express from "express";
import axios from "axios";
import crypto from "crypto";

const app = express();
app.use(express.json());

// ======================
// Vtiger Config
// ======================
const VTIGER_URL =
  "https://activ3websolutions.od2.vtiger.com/webservice.php";

const USERNAME = "activ3websolutions@gmail.com";
const ACCESS_KEY = "jS2IIxVQ0Y9zU5K9";

// ======================
// LOGIN FUNCTION
// ======================
async function loginToVtiger() {
  // 1. Get challenge token
  const challengeRes = await axios.get(
    `${VTIGER_URL}?operation=getchallenge&username=${USERNAME}`
  );

  const token = challengeRes.data.result.token;

  // 2. Create MD5 hash (CRITICAL STEP)
  const hash = crypto
    .createHash("md5")
    .update(token + ACCESS_KEY)
    .digest("hex");

  // 3. Login request
  const form = new URLSearchParams();
  form.append("operation", "login");
  form.append("username", USERNAME);
  form.append("accessKey", hash);

  const loginRes = await axios.post(VTIGER_URL, form);

  if (!loginRes.data.success) {
    throw new Error(
      "Login failed: " + JSON.stringify(loginRes.data)
    );
  }

  return loginRes.data.result.sessionName;
}

// ======================
// CREATE LEAD ENDPOINT
// ======================
app.post("/create-lead", async (req, res) => {
  try {
    const sessionName = await loginToVtiger();

    const { firstname, lastname, email, phone } = req.body;

    const element = {
      firstname: firstname || "",
      lastname: lastname || "",
      email: email ? [{ emailaddress: email, optout: 0 }] : [],
      phone: phone || ""
    };

    const form = new URLSearchParams();
    form.append("operation", "create");
    form.append("sessionName", sessionName);
    form.append("elementType", "Leads");
    form.append("element", JSON.stringify(element));

    const response = await axios.post(VTIGER_URL, form);

    res.json(response.data);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ======================
// TEST ROUTE
// ======================
app.get("/", (req, res) => {
  res.send("Vtiger API is running 🚀");
});

// ======================
// START SERVER
// ======================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});