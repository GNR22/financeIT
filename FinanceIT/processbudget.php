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

// Retrieve the 'amount' from the POST request and convert it to a float
$amount = isset($_POST['amount']) ? floatval($_POST['amount']) : 0;

// Retrieve the 'frequency' from the POST request (e.g., 'perday', 'perweek', 'permonth')
$frequency = isset($_POST['frequency']) ? $_POST['frequency'] : '';

// Validate the input: ensure 'amount' is greater than 0 and 'frequency' is valid
if ($amount > 0 && in_array($frequency, ['perday', 'perweek', 'permonth'])) {
    // Initialize an array to store the values for each frequency
    $columns = ['perday' => 0, 'perweek' => 0, 'permonth' => 0];

    // Assign the input amount to the appropriate frequency column
    $columns[$frequency] = $amount;

    // Prepare an SQL statement to insert the data into the 'budget' table
    $stmt = $conn->prepare("INSERT INTO budget (perday, perweek, permonth) VALUES (?, ?, ?)");
    $stmt->bind_param("ddd", $columns['perday'], $columns['perweek'], $columns['permonth']); // Bind the values as floats (doubles)

    // Execute the statement and check if it was successful
    if ($stmt->execute()) {
        echo "Entry recorded successfully. <a href='displaybudget.php'>View Records</a>"; // Success message with a link to view records
    } else {
        echo "Error: " . $stmt->error; // Display the error if the execution fails
    }

    $stmt->close(); // Close the prepared statement
} else {
    echo "Invalid input!"; // Display an error message for invalid input
}

$conn->close(); // Close the database connection
?>
