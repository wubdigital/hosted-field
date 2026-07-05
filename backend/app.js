let fields;

$(document).ready(function () {
  // 1. אתחול שדות ה-Hosted Fields
  fields = TzlaHostedFields.create({
    sandbox: false, // חובה להשאיר false גם בטסטים
    fields: {
      credit_card_number: {
        selector: "#credit_card_number",
        placeholder: "0000 0000 0000 0000",
        tabindex: 1,
      },
      expiry: {
        selector: "#expiry",
        placeholder: "12/25",
        version: "1", // שדה טקסט יחיד לתוקף
      },
      cvv: {
        selector: "#cvv",
        placeholder: "123",
        tabindex: 3,
      },
    },
    styles: {
      // עיצוב שחל על ה-inputs בתוך ה-iframe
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

  // 2. האזנה לשליחת הטופס ומניעת שליחה רגילה
  $("#payment_form").on("submit", function (e) {
    e.preventDefault(); // חובה כדי למנוע ריענון של העמוד
    chargeCcData();
  });
});

// 3. פונקציית החיוב
function chargeCcData() {
  // איפוס שגיאות קודמות
  $(".error-message").text("");
  $("#submit_btn").prop("disabled", true).text("מעבד תשלום...");

  fields.charge(
    {
      // פרמטרי חובה לבקשה
      terminal_name: $("#terminal_name").val(),
      amount: $("#amount").val(),
      thtk: $("#thtk").val(), // טוקן ה-Handshake שחובה לייצר בשרת

      // פרמטרים אופציונליים לדוגמה (ניתן להוסיף currency, contact, email וכו')
      currency: "1", // 1 = שקלים
    },
    function (err, response) {
      $("#submit_btn").prop("disabled", false).text("שלם עכשיו");

      if (err) {
        handleErrors(err);
      } else if (response) {
        parseResponse(response);
      }
    },
  );
}

// 4. פונקציית טיפול בשגיאות מה-API (ולידציה או סירובים)
function handleErrors(error) {
  if (error.messages && Array.isArray(error.messages)) {
    error.messages.forEach(function (message) {
      // הצגת השגיאה תחת השדה הרלוונטי
      $("#errors_for_" + message.param).text(message.message);
    });
  } else {
    // שגיאת תקשורת כללית או שגיאת סינטקס
    $("#general_error").text("אירעה שגיאה בעיבוד התשלום. אנא נסה שנית.");
    console.error("Charge Error:", error);
  }
}

// 5. טיפול בתשובה תקינה (Response Codes)
function parseResponse(response) {
  // response.Response === '000' אומר שהעסקה אושרה בהצלחה
  if (response.Response === "000") {
    alert("התשלום עבר בהצלחה! מספר אישור: " + response.ConfirmationCode);
    // כאן מומלץ להפנות את המשתמש לעמוד תודה (Thank You Page)
  } else {
    // שגיאה מחברת האשראי (למשל חריגה ממסגרת, כרטיס חסום וכו')
    $("#general_error").text("העסקה סורבה. קוד שגיאה: " + response.Response);
  }
}
