# Expense Management System - Refactored Architecture

## Overview
This document describes the refactored expense management system following a clean MVC architecture with proper separation of concerns.

## Architecture Pattern
**Controller → Service → Model**

### 1. Controller Layer (`expense.controller.js`)
- **Purpose**: Handle HTTP requests and responses only
- **Responsibilities**:
  - Parse request parameters
  - Call service layer methods
  - Format and return responses
  - Handle basic request validation
- **No SQL queries or business logic**

### 2. Service Layer (`expense.service.js`)
- **Purpose**: Contains business logic and validations
- **Responsibilities**:
  - Role-based access control logic
  - Data validation and transformation
  - Coordinate calls to model layer
  - Handle business rules
- **No direct database queries**

### 3. Model Layer (`expense.model.js`)
- **Purpose**: Database operations only
- **Responsibilities**:
  - Execute SQL queries using parameterized statements
  - Return raw database results
  - Handle database-specific operations
- **No business logic or response formatting**

## Database Schema Assumptions

### Tables Used:
- `expenses` - Main expense records
- `users` - User information
- `departments` - Department information
- `expense_workflow_history` - Audit trail for status changes

### Key Fields:
```sql
-- expenses table
expense_id, user_id, department_id, bill_no, approved_by,
month_of_expense, amount, expense_date, particulars, status,
created_at, modified_on, category_id, workflow_status,
remark, forwarded, batch_reference_id

-- expense_workflow_history table
workflow_history_id, expense_id, action_by_user_id,
action_to_user_id, action_type, comments, action_date
```

## API Endpoints

### Get Expenses by Role
```
GET /api/expenses/by-role
Authorization: Bearer <token>
```
- **Admin/Finance**: Returns all expenses
- **Manager**: Returns expenses from their department
- **User**: Returns only their own expenses

### Submit Expense
```
POST /api/expenses/submit
Authorization: Bearer <token>
Content-Type: application/json

{
  "BillNo": "BILL-001",
  "MonthOfExpense": "2024-03",
  "Amount": 1500.00,
  "ExpenseDate": "2024-03-15",
  "Particulars": "Office supplies",
  "CategoryId": 1,
  "Remark": "Urgent purchase",
  "BatchReferenceId": "BATCH-001"
}
```

### Update Expense Status
```
PUT /api/expenses/:id/approve
PUT /api/expenses/:id/reject
Authorization: Bearer <token>
Content-Type: application/json

{
  "comments": "Approved for purchase"
}
```

### Get Expense by ID
```
GET /api/expenses/:id
Authorization: Bearer <token>
```

## Validation Rules

### Expense Submission:
- `Amount` must be > 0
- `ExpenseDate` is required
- `Amount` cannot exceed 1,000,000 (configurable)

### Status Updates:
- Status must be either "Approved" or "Rejected"
- Only Managers, Admins, and Finance users can update status
- Expense must exist before status update

## PostgreSQL Features Used

### Parameterized Queries:
```javascript
// Instead of MSSQL @params
const query = 'SELECT * FROM expenses WHERE user_id = $1';
const result = await pool.query(query, [userId]);
```

### RETURNING Clause:
```sql
INSERT INTO expenses (...) VALUES (...) RETURNING expense_id;
```

### LEFT JOINs for Related Data:
```sql
FROM expenses e
LEFT JOIN users u ON e.user_id = u.user_id
LEFT JOIN departments d ON e.department_id = d.department_id
```

## Error Handling

### Controller Level:
- Catches service layer errors
- Returns standardized error responses
- Uses `asyncHandler` middleware

### Service Level:
- Validates business rules
- Throws descriptive error messages
- Handles data transformation

### Model Level:
- Handles database connection errors
- Returns raw database results or throws errors

## Response Format

### Success Response:
```json
{
  "success": true,
  "data": [...],
  "message": "Operation completed successfully"
}
```

### Error Response:
```json
{
  "success": false,
  "data": null,
  "message": "Error description"
}
```

## Security Considerations

- All routes require authentication
- Role-based authorization for sensitive operations
- Parameterized queries prevent SQL injection
- Input validation on all user data
- Audit trail for status changes

## Testing the Refactored Code

1. **Start the server**:
   ```bash
   cd backend
   npm start
   ```

2. **Test endpoints** with Postman or curl:
   ```bash
   # Get expenses by role
   curl -H "Authorization: Bearer <token>" http://localhost:4000/api/expenses/by-role

   # Submit expense
   curl -X POST -H "Authorization: Bearer <token>" \
        -H "Content-Type: application/json" \
        -d '{"Amount": 100, "ExpenseDate": "2024-03-15"}' \
        http://localhost:4000/api/expenses/submit
   ```

## Migration Notes

- Converted from MSSQL to PostgreSQL syntax
- Replaced `@param` with `$1, $2` parameterization
- Changed `OUTPUT INSERTED.id` to `RETURNING id`
- Updated table and column names to snake_case
- Maintained all existing functionality while improving architecture