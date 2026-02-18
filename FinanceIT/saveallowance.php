<?php
$servername = "localhost"; // Database server
$username = "root"; // Database username
$password = ""; // Database password
$dbname = "ryandb"; // Database name

// Establish a connection to the database
$conn = new mysqli($servername, $username, $password, $dbname);

// Check if the connection failed
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error); // Stop execution if connection fails
}

// Retrieve the 'perday', 'perweek', and 'permonth' values from the POST request
// Use null coalescing operator to set default values to 0 if not provided
$perday = $_POST['perday'] ?? 0;
$perweek = $_POST['perweek'] ?? 0;
$permonth = $_POST['permonth'] ?? 0;

// Prepare an SQL statement to insert the data into the 'budget' table
$stmt = $conn->prepare("INSERT INTO budget (perday, perweek, permonth) VALUES (?, ?, ?)");
$stmt->bind_param("ddd", $perday, $perweek, $permonth); // Bind the values as floats (doubles)

// Execute the statement and check if it was successful
if ($stmt->execute()) {
    echo "Transaction saved!"; // Success message
} else {
    echo "Error: " . $stmt->error; // Display the error if the execution fails
}

// Close the prepared statement
$stmt->close();

// Close the database connection
$conn->close();
?>
