let fields;

$(document).ready(function () {
  // 1. אתחול שדות ה-Hosted Fields
  fields = TzlaHostedFields.create({
    sandbox: false,
    fields: {
      credit_card_number: {
        selector: "#credit_card_number",
        placeholder: "0000 0000 0000 0000",
        tabindex: 1,
      },
      expiry: {
        selector: "#expiry",
        placeholder: "12/25",
        version: "1",
      },
      cvv: {
        selector: "#cvv",
        placeholder: "123",
        tabindex: 3,
      },
    },
    styles: {
      input: {
        "font-family": "Arial, sans-serif",
        "font-size": "16px",
        color: "#333",
        width: "100%",
        height: "100%",
        "box-sizing": "border-box",
      },
    },
  });

  // 2. האזנה לשליחת הטופס
  $("#payment_form").on("submit", function (e) {
    e.preventDefault();
    chargeCcData();
  });
});

// 3. פונקציית החיוב
function chargeCcData() {
  $(".error-message").text("");
  $("#submit_btn").prop("disabled", true).text("מעבד תשלום...");

  // הנה השורה שהייתה חסרה! אנחנו מגדירים את המשתנה ולוקחים את הסכום מהשדה
  const amountToCharge = $("#amount").val();

  // פנייה לשרת ה-Node.js שלנו (V2) לקבלת טוקן
  fetch(`/api/get-thtk?amount=${amountToCharge}`)
    .then((res) => {
      if (!res.ok) throw new Error("שגיאה בקבלת טוקן אבטחה מהשרת");
      return res.json();
    })
    .then((data) => {
      if (!data.thtk)
        throw new Error("טוקן ה-Handshake (thtk) חסר בתשובת השרת");

      console.log("התקבל THTK בהצלחה:", data.thtk);

      // שליחת החיוב הרשמי לטרנזילה עם שם המסוף האמיתי והסכום
      fields.charge(
        {
          terminal_name: "tranzila3ds",
          amount: amountToCharge,
          thtk: data.thtk,
          currency: "1",
        },
        function (err, response) {
          console.log("Tranzila Error Object:", err);
          console.log("Tranzila Response Object:", response);

          $("#submit_btn").prop("disabled", false).text("שלם עכשיו");

          if (err) {
            handleErrors(err);
          } else if (response) {
            parseResponse(response);
          }
        },
      );
    })
    .catch((error) => {
      $("#general_error").text("אירעה שגיאה: " + error.message);
      $("#submit_btn").prop("disabled", false).text("שלם עכשיו");
      console.error("Fetch THTK Error:", error);
    });
}

// 4. פונקציית טיפול בשגיאות מה-API
function handleErrors(error) {
  if (error.messages && Array.isArray(error.messages)) {
    error.messages.forEach(function (message) {
      $("#errors_for_" + message.param).text(message.message);
    });
  } else {
    $("#general_error").text("אירעה שגיאה בעיבוד התשלום. אנא נסה שנית.");
    console.error("Charge Error:", error);
  }
}

// 5. טיפול בתשובה (Response Codes)
function parseResponse(response) {
  // בדיקה אם טרנזילה זרקה שגיאת ולידציה לפני החיוב
  if (response.errors && response.errors.length > 0) {
    console.error("Tranzila Validation Errors:", response.errors);
    const errorMsg = response.errors[0].message || "שגיאת אימות נתונים";
    $("#general_error").text("שגיאה: " + errorMsg);
    return;
  }

  // בדיקה אם העסקה עברה מול חברת האשראי
  if (response.transaction_response) {
    if (response.transaction_response.Response === "000") {
      alert(
        "התשלום עבר בהצלחה! מספר אישור: " +
          response.transaction_response.ConfirmationCode,
      );
    } else {
      $("#general_error").text(
        "העסקה סורבה. קוד: " + response.transaction_response.Response,
      );
    }
  } else {
    $("#general_error").text("שגיאה לא ידועה בתשובת השרת.");
  }
}
