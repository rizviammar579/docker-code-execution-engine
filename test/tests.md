# Docker C++ Execution Engine --- Functional Tests

**Test date:** 26 December 2026\
**Endpoint:** `POST http://localhost:3000/api/execute`\
**Content-Type:** `application/json`

All ten functional tests passed.

------------------------------------------------------------------------

## Test 1 --- Basic C++ execution

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nusing namespace std;\nint main() { cout << \"Hello World\"; return 0; }"
}
```

### Actual response

``` json
{
  "status": "success",
  "stdout": "Hello World",
  "stderr": "",
  "exitCode": 0,
  "executionTime": 144.5813630000339
}
```

**Result: PASS**

-   Program compiled and executed successfully.
-   Standard output was captured correctly.
-   Exit code was `0`.

------------------------------------------------------------------------

## Test 2 --- Stdin input

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nusing namespace std;\nint main() { int a, b; cin >> a >> b; cout << a + b; }",
  "stdin": "10 20"
}
```

### Actual response

``` json
{
  "status": "success",
  "stdout": "30",
  "stderr": "",
  "exitCode": 0,
  "executionTime": 124.98091799998656
}
```

**Result: PASS**

-   Input `10 20` was passed to the program.
-   The program returned `30`.
-   Standard input and output handling worked correctly.

------------------------------------------------------------------------

## Test 3 --- Compilation error

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nint main() { int x = ; }"
}
```

### Actual response

``` json
{
  "status": "compilation_error",
  "stdout": "",
  "stderr": "main.cpp: In function 'int main()':\nmain.cpp:2:22: error: expected primary-expression before ';' token\n    2 | int main() { int x = ; }\n      |                      ^\n",
  "exitCode": 1,
  "executionTime": 1427.0588710000156
}
```

**Result: PASS**

-   Invalid C++ code was rejected by the compiler.
-   Compiler diagnostics were captured in `stderr`.
-   The API returned `compilation_error` with exit code `1`.

------------------------------------------------------------------------

## Test 4 --- Runtime error

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nint main() { int *p = nullptr; *p = 10; }"
}
```

### Actual response

``` json
{
  "status": "runtime_error",
  "stdout": "",
  "stderr": "",
  "exitCode": 139,
  "executionTime": 169.48262200003956
}
```

**Result: PASS**

-   The code compiled, but the process crashed during execution.
-   Exit code `139` indicated termination due to a segmentation fault in
    this environment.
-   The API classified the result as `runtime_error`.

------------------------------------------------------------------------

## Test 5 --- Execution timeout

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nint main() { while(true) {} }"
}
```

### Actual response

``` json
{
  "status": "timeout",
  "stdout": "",
  "stderr": "",
  "exitCode": null,
  "executionTime": 5242.736122000031
}
```

**Result: PASS**

-   The infinite loop did not run indefinitely.
-   The execution was terminated by the configured 5-second timeout.
-   The measured duration was approximately 5.24 seconds, including
    scheduling and termination overhead.

------------------------------------------------------------------------

## Test 6 --- Empty stdin

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\n#include <string>\nusing namespace std;\nint main() { string s; getline(cin, s); cout << \"Finished\"; }",
  "stdin": ""
}
```

### Actual response

``` json
{
  "status": "success",
  "stdout": "Finished",
  "stderr": "",
  "exitCode": 0,
  "executionTime": 123.50031699996907
}
```

**Result: PASS**

-   An explicitly provided empty string was accepted as stdin.
-   The input stream was correctly closed.
-   The program completed successfully.

------------------------------------------------------------------------

## Test 7 --- Large C++ data structure (BST) execution

### Request

**Language:** `cpp`

**Stdin:**

``` text
9
50 30 70 20 40 60 80 35 45
60
30
```

**C++ source code:**

``` cpp
#include <iostream>
#include <queue>
#include <algorithm>
using namespace std;

struct Node {
    int data;
    Node* left;
    Node* right;

    Node(int val) : data(val), left(nullptr), right(nullptr) {}
};

class BST {
private:
    Node* root;

    Node* insert(Node* node, int val) {
        if (!node) return new Node(val);
        if (val < node->data) node->left = insert(node->left, val);
        else if (val > node->data) node->right = insert(node->right, val);
        return node;
    }

    bool search(Node* node, int val) {
        if (!node) return false;
        if (node->data == val) return true;
        return val < node->data ? search(node->left, val) : search(node->right, val);
    }

    Node* findMin(Node* node) {
        while (node && node->left) node = node->left;
        return node;
    }

    Node* remove(Node* node, int val) {
        if (!node) return nullptr;

        if (val < node->data) node->left = remove(node->left, val);
        else if (val > node->data) node->right = remove(node->right, val);
        else {
            if (!node->left) {
                Node* temp = node->right;
                delete node;
                return temp;
            }

            if (!node->right) {
                Node* temp = node->left;
                delete node;
                return temp;
            }

            Node* temp = findMin(node->right);
            node->data = temp->data;
            node->right = remove(node->right, temp->data);
        }

        return node;
    }

    void inorder(Node* node) {
        if (!node) return;
        inorder(node->left);
        cout << node->data << ' ';
        inorder(node->right);
    }

    void preorder(Node* node) {
        if (!node) return;
        cout << node->data << ' ';
        preorder(node->left);
        preorder(node->right);
    }

    void postorder(Node* node) {
        if (!node) return;
        postorder(node->left);
        postorder(node->right);
        cout << node->data << ' ';
    }

    int height(Node* node) {
        if (!node) return 0;
        return 1 + max(height(node->left), height(node->right));
    }

    int countNodes(Node* node) {
        if (!node) return 0;
        return 1 + countNodes(node->left) + countNodes(node->right);
    }

public:
    BST() : root(nullptr) {}

    void insert(int val) { root = insert(root, val); }
    bool search(int val) { return search(root, val); }
    void remove(int val) { root = remove(root, val); }

    void displayInorder() {
        inorder(root);
        cout << '\n';
    }

    void displayPreorder() {
        preorder(root);
        cout << '\n';
    }

    void displayPostorder() {
        postorder(root);
        cout << '\n';
    }

    int getHeight() { return height(root); }
    int getCount() { return countNodes(root); }

    void levelOrder() {
        if (!root) return;

        queue<Node*> q;
        q.push(root);

        while (!q.empty()) {
            Node* current = q.front();
            q.pop();

            cout << current->data << ' ';

            if (current->left) q.push(current->left);
            if (current->right) q.push(current->right);
        }

        cout << '\n';
    }

    ~BST() {
        clear(root);
    }

private:
    void clear(Node* node) {
        if (!node) return;
        clear(node->left);
        clear(node->right);
        delete node;
    }
};

int main() {
    BST tree;
    int n;
    cin >> n;

    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        tree.insert(x);
    }

    cout << "Inorder: ";
    tree.displayInorder();

    cout << "Preorder: ";
    tree.displayPreorder();

    cout << "Postorder: ";
    tree.displayPostorder();

    cout << "Level order: ";
    tree.levelOrder();

    cout << "Height: " << tree.getHeight() << '\n';
    cout << "Node count: " << tree.getCount() << '\n';

    int key;
    cin >> key;

    cout << "Search " << key << ": "
         << (tree.search(key) ? "Found" : "Not found") << '\n';

    int del;
    cin >> del;
    tree.remove(del);

    cout << "After deleting " << del << ": ";
    tree.displayInorder();

    cout << "Node count after deletion: " << tree.getCount() << '\n';

    return 0;
}
```

### Actual response

``` json
{
  "status": "success",
  "stdout": "Inorder: 20 30 35 40 45 50 60 70 80 \nPreorder: 50 30 20 40 35 45 70 60 80 \nPostorder: 20 35 45 40 30 60 80 70 50 \nLevel order: 50 30 70 20 40 60 80 35 45 \nHeight: 4\nNode count: 9\nSearch 60: Found\nAfter deleting 30: 20 35 40 45 50 60 70 80 \nNode count after deletion: 8\n",
  "stderr": "",
  "exitCode": 0,
  "executionTime": 189.64081699994858
}
```

**Result: PASS**

-   Successfully compiled and executed a larger C++ program.
-   Handled classes, pointers, recursion and dynamic memory allocation.
-   Successfully used the STL `queue` container.
-   Processed multiple stdin values.
-   Correctly performed BST insertion, searching and deletion.
-   Generated correct inorder, preorder, postorder and level-order
    traversals.
-   Execution completed in approximately 190 ms.

------------------------------------------------------------------------

## Test 8 --- Stdout output limit

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nusing namespace std;\nint main() {\n    while (true) {\n        cout << \"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\" << endl;\n    }\n    return 0;\n}"
}
```

### Actual response

``` json
{
  "status": "output_limit_exceeded",
  "stdout": "[Truncated: approximately 1 MB of repeated A characters]",
  "stderr": "",
  "exitCode": null,
  "executionTime": 877.3082799999975
}
```

**Result: PASS**

-   The program continuously generated standard output.
-   The configured 1 MB stdout limit was reached.
-   Execution was terminated after the output limit was exceeded.
-   The API returned `output_limit_exceeded`.
-   Stderr remained empty.

------------------------------------------------------------------------

## Test 9 --- Stderr output limit

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nusing namespace std;\nint main() {\n    while (true) {\n        cerr << \"BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB\" << endl;\n    }\n    return 0;\n}"
}
```

### Actual response

``` json
{
  "status": "output_limit_exceeded",
  "stdout": "",
  "stderr": "[Truncated: approximately 1 MB of repeated B characters]",
  "exitCode": null,
  "executionTime": 1093.8884090000065
}
```

**Result: PASS**

-   The program continuously generated standard error output.
-   The configured 1 MB stderr limit was reached.
-   Execution was terminated after the output limit was exceeded.
-   The API returned `output_limit_exceeded`.
-   Stdout remained empty.

------------------------------------------------------------------------

## Test 10 --- Compilation timeout

### Request

``` json
{
  "language": "cpp",
  "code": "#include <iostream>\nusing namespace std;\nint main() { cout << \"Hello World\"; }"
}
```

**Configuration:** `COMPILATION_TIMEOUT = 100 ms` ( for test purpose only, originally 10s ).

### Actual response

``` json
{
    "status": "compilation_timeout",
    "stdout": "",
    "stderr": "\nCompilation timed out.",
    "exitCode": null,
    "executionTime": 1003.6224260000004
}
```

**Result: PASS**

-   The compilation timeout condition was triggered.
-   The API returned `compilation_timeout`.
-   The compiler execution was interrupted.
-   Exit code was `null`.
-   The measured duration was approximately 1.00 seconds.


------------------------------------------------------------------------

## Summary

| # | Test case | Expected behavior | Result |
|---:|---|---|:---:|
| 1 | Basic execution | Print `Hello World` | PASS |
| 2 | Stdin input | Read `10 20`, print `30` | PASS |
| 3 | Compilation error | Return compiler diagnostics | PASS |
| 4 | Runtime error | Detect non-zero process exit | PASS |
| 5 | Execution timeout | Terminate an infinite loop | PASS |
| 6 | Empty stdin | Handle empty input successfully | PASS |
| 7 | Large C++ data structure (BST) | Compile and execute complex BST operations | PASS |
| 8 | Stdout output limit | Stop execution after 1 MB stdout | PASS |
| 9 | Stderr output limit | Stop execution after 1 MB stderr | PASS |
| 10 | Compilation timeout | Terminate compilation after the configured timeout | PASS |          

------------------------------------------------------------------------

**Overall: 10/10 functional tests passed.**

------------------------------------------------------------------------

## Scope and limitations

These tests verify the current C++ execution flow and its basic
input/output and error handling. They do **not** establish that the
engine is safe for arbitrary untrusted code.

Before exposing the engine to untrusted programs, add and test
appropriate container protections, including CPU, memory, and process
limits, network isolation, restricted privileges, output limits, and
reliable cleanup.
