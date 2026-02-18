<?php
$servername = "localhost"; // Database server
$username = "root"; // Database username
$password = ""; // Database password
$dbname = "ryandb"; // Database name

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error); // Stop execution if connection fails
}

// Check if all required POST fields are set
if (isset($_POST['item'], $_POST['amount'], $_POST['date'])) {
    $expense = $_POST['item']; // Retrieve the expense item from the POST request
    $price = $_POST['amount']; // Retrieve the amount from the POST request
    $date = $_POST['date']; // Retrieve the date from the POST request
} else {
    die("Error: All fields are required."); // Stop execution if any field is missing
}

// Validate that the price is a positive number
if (!is_numeric($price) || $price <= 0) {
    die("Error: Price must be a positive number."); // Stop execution if validation fails
}

// Validate that the date is in the correct format (YYYY-MM-DD)
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    die("Error: Invalid date format. Use YYYY-MM-DD."); // Stop execution if validation fails
}

// Prepare and bind the SQL statement to insert the data into the 'expenses' table
$stmt = $conn->prepare("INSERT INTO expenses (Expenses, Price, Date) VALUES (?, ?, ?)");
$stmt->bind_param("sds", $expense, $price, $date); // Bind the values (string, double, string)

// Execute the statement and check if it was successful
if ($stmt->execute()) {
    echo "Expense added successfully."; // Success message
} else {
    error_log("Database error: " . $stmt->error); // Log the error for debugging
    echo "An error occurred. Please try again later."; // Generic error message for the user
}

// Close the prepared statement
$stmt->close();

// Close the database connection
$conn->close();
?>
