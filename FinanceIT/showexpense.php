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

// SQL query to select data from the 'expenses' table, ordered by date in ascending order
$sql = "SELECT id, Expenses, Price, Date FROM expenses ORDER BY Date ASC";
$result = $conn->query($sql); // Execute the query

// Prepare an array to hold the fetched data
$expenses = [];

if ($result->num_rows > 0) {
  // Loop through each row in the result set and add it to the array
  while($row = $result->fetch_assoc()) {
    $expenses[] = $row; // Append the row to the expenses array
  }
}

// Set the response type to JSON
header('Content-Type: application/json');

// Encode the expenses array as a JSON string and output it
echo json_encode($expenses);

// Close the database connection
$conn->close();
?>
