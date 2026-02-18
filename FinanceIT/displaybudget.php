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

// SQL query to fetch all records from the 'budget' table, ordered by 'id'
$sql = "SELECT * FROM budget ORDER BY id ASC";
$result = $conn->query($sql); // Execute the query

// Check if there are any rows in the result
if ($result->num_rows > 0) {
    // Loop through each row in the result set
    while ($row = $result->fetch_assoc()) {
        // Output a table row with the data
        echo "<tr>
                <td>" . $row["id"] . "</td> <!-- Display the ID -->
                <td>₱" . number_format($row["perday"], 2) . "</td> <!-- Format and display 'perday' -->
                <td>₱" . number_format($row["perweek"], 2) . "</td> <!-- Format and display 'perweek' -->
                <td>₱" . number_format($row["permonth"], 2) . "</td> <!-- Format and display 'permonth' -->
              </tr>";
    }
} else {
    // If no records are found, display a message
    echo "<tr><td colspan='4'>No records found</td></tr>";
}

// Close the database connection
$conn->close();
?>
