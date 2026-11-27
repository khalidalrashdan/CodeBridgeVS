export const cleanCode = (code) => code.toLowerCase().replace(/\s+/g, "").trim();

export const lessons = [
  {
    id: 1, title: "📦 Lesson 1: Variables", rows: 5, placeholder: "Write your Java code here...",
    body: (
      <>
        <p>A variable is used to store information.</p>
        <p>💡 <strong>Example:</strong></p>
        <pre><code>int age = 15;</code></pre>
        <p>Here, <strong>age</strong> stores the number <strong>15</strong>.</p>
      </>
    ),
    question: (
      <p>Write a Java statement that creates an integer variable called <strong>age</strong> and assigns it the value <strong>15</strong>.</p>
    ),
    check: (c) => c === "intage=15;" || c === "intage=15",
    hint: "❌ Not quite. Try: int age = 15;",
  },
  {
    id: 2, title: "🔤 Lesson 2: Data Types", rows: 5, placeholder: 'Example: String name = "Alex";',
    body: (
      <>
        <p>Java has different data types.</p>
        <ul>
          <li>🔤 <strong>String</strong> stores text.</li>
          <li>🔢 <strong>int</strong> stores whole numbers.</li>
          <li>🔣 <strong>double</strong> stores decimal numbers.</li>
          <li>✅ <strong>boolean</strong> stores true or false.</li>
        </ul>
      </>
    ),
    question: (
      <>
        <p>Write a Java statement that creates a <strong>String</strong> variable called <strong>name</strong> and stores your name in it.</p>
        <p>For example, if your name is Alex, the variable should store <strong>"Alex"</strong>.</p>
      </>
    ),
    check: (c) => c.includes("stringname=") && c.includes('"'),
    hint: '❌ Not quite. Try: String name = "YourName";',
  },
  {
    id: 3, title: "🤔 Lesson 3: If Statements", rows: 8, placeholder: "Write your if statement here...",
    body: (
      <>
        <p>An if statement allows a program to make decisions.</p>
        <p>💡 <strong>Example:</strong></p>
        <pre><code>{`if (age >= 18) {
    System.out.println("Adult");
}`}</code></pre>
      </>
    ),
    question: (
      <>
        <p>Write a Java <strong>if statement</strong> that checks whether the variable <strong>age</strong> is greater than or equal to <strong>18</strong>.</p>
        <p>If the condition is true, the program should print:</p>
        <pre><code>Adult</code></pre>
      </>
    ),
    check: (c) => c.includes("if(age>=18)") && c.includes('system.out.println("adult")'),
    hint: '❌ Check the condition age >= 18 and print "Adult".',
  },
  {
    id: 4, title: "🔄 Lesson 4: Loops", rows: 8, placeholder: "Write your for loop here...",
    body: (
      <>
        <p>A loop repeats code multiple times.</p>
        <p>💡 <strong>Example:</strong></p>
        <pre><code>{`for (int i = 0; i < 5; i++) {
    System.out.println(i);
}`}</code></pre>
      </>
    ),
    question: (
      <>
        <p>Write a Java <strong>for loop</strong> that runs 5 times.</p>
        <p>The loop should start at <strong>0</strong> and increase the variable <strong>i</strong> by <strong>1</strong> each time.</p>
        <p>Inside the loop, print the value of <strong>i</strong>.</p>
      </>
    ),
    check: (c) => c.includes("for(inti=0;i<5;i++)") && c.includes("system.out.println(i)"),
    hint: "❌ Check that the loop starts at 0, uses i < 5, increases i by 1, and prints i.",
  },
];

const introLesson = (id, title, body, question, check, hint) => ({
  id: `${id}-intro`,
  title,
  rows: 6,
  body,
  question,
  check,
  hint,
});

const conceptLesson = (id, title, explanation, example, prompt, check, hint) => ({
  id,
  title,
  rows: 6,
  body: (
    <>
      <p>{explanation}</p>
      <p><strong>Example:</strong></p>
      <pre><code>{example}</code></pre>
    </>
  ),
  question: <p>{prompt}</p>,
  check,
  hint,
});

export const lessonsByCourse = {
  html: [
    introLesson(
      "html",
      "HTML elements",
      <><p>HTML gives a web page its structure. Elements use an opening tag, content, and a closing tag.</p><pre><code>&lt;h1&gt;Welcome&lt;/h1&gt;</code></pre><p>This creates a top-level heading.</p></>,
      <p>Write an <strong>h1</strong> element containing the word <strong>Hello</strong>.</p>,
      (code) => code.includes("<h1>") && code.includes("hello") && code.includes("</h1>"),
      "Use an opening h1 tag, the text Hello, and a closing h1 tag."
    ),
    conceptLesson("html-02", "Paragraphs", "The p element groups a paragraph of text.", "<p>My first web page.</p>", "Write a paragraph element containing the text Coding is fun.", (code) => code.includes("<p>") && code.includes("codingisfun") && code.includes("</p>"), "Wrap the text in opening and closing p tags."),
    conceptLesson("html-03", "Links", "The a element links to another page. Its href attribute holds the destination.", '<a href="https://example.com">Visit</a>', 'Write a link to https://example.com with the visible text Visit.', (code) => code.includes('<ahref="https://example.com">') && code.includes("visit</a>"), "Use an a element with the URL in href and Visit between the tags."),
    conceptLesson("html-04", "Images", "The img element displays an image. The src and alt attributes describe its source and meaning.", '<img src="cat.jpg" alt="A cat">', 'Write an image element with src="cat.jpg" and alt text "A cat".', (code) => code.includes('<img') && code.includes('src="cat.jpg"') && code.includes('alt="acat"'), "Add src and alt attributes to an img element."),
    conceptLesson("html-05", "Lists", "Use ul for a bullet list and li for each item.", "<ul><li>Apples</li></ul>", "Write a bullet list with one list item, Apples.", (code) => code.includes("<ul>") && code.includes("<li>apples</li>") && code.includes("</ul>"), "Put an li element inside a ul element."),
    conceptLesson("html-06", "Page sections", "The header element marks introductory content for a page or section.", "<header><h1>News</h1></header>", "Write a header element containing the text Welcome.", (code) => code.includes("<header>") && code.includes("welcome") && code.includes("</header>"), "Wrap Welcome in opening and closing header tags."),
    conceptLesson("html-07", "Buttons", "The button element creates a control that a user can activate.", "<button>Save</button>", "Write a button whose label is Send.", (code) => code.includes("<button>send</button>") && code.includes("</button>"), "Put Send between button tags."),
    conceptLesson("html-08", "Text inputs", "An input element can collect a short value. Its type attribute controls what it accepts.", '<input type="text">', 'Write a text input with the name attribute set to "username".', (code) => code.includes('<input') && code.includes('type="text"') && code.includes('name="username"'), "Add type and name attributes to an input element."),
    conceptLesson("html-09", "Forms", "A form groups controls that collect and submit user information.", '<form action="/signup"></form>', 'Write a form with action="/signup".', (code) => code.includes('<formaction="/signup">') && code.includes("</form>"), "Set the form action and include its closing tag."),
    conceptLesson("html-10", "Semantic emphasis", "The strong element marks text as important, giving it meaning beyond its visual appearance.", "<strong>Important</strong>", "Write a strong element containing the word Important.", (code) => code.includes("<strong>important</strong>"), "Wrap Important in strong tags."),
  ],
  css: [
    introLesson(
      "css",
      "CSS rules",
      <><p>CSS controls how HTML elements look. A rule selects an element, then sets properties inside braces.</p><pre><code>p &#123; color: blue; &#125;</code></pre><p>This rule makes paragraph text blue.</p></>,
      <p>Write a CSS rule that sets the <strong>body</strong> text color to <strong>blue</strong>.</p>,
      (code) => code.includes("body{") && code.includes("color:blue;"),
      "Select body, then set color to blue inside braces."
    ),
    conceptLesson("css-02", "Text size", "The font-size property controls how large text appears.", "h1 { font-size: 32px; }", "Write a rule that gives h1 a font size of 32px.", (code) => code.includes("h1{") && code.includes("font-size:32px;"), "Set font-size to 32px inside an h1 rule."),
    conceptLesson("css-03", "Background colors", "The background-color property sets an element's background.", "body { background-color: white; }", "Set the body background-color to white.", (code) => code.includes("body{") && code.includes("background-color:white;"), "Use background-color: white in the body rule."),
    conceptLesson("css-04", "Spacing inside", "Padding adds space between an element's content and its border.", ".card { padding: 16px; }", "Give the .card class 16px of padding.", (code) => code.includes(".card{") && code.includes("padding:16px;"), "Select .card and set padding to 16px."),
    conceptLesson("css-05", "Spacing outside", "Margin adds space around an element, outside its border.", "p { margin: 12px; }", "Give paragraphs a margin of 12px.", (code) => code.includes("p{") && code.includes("margin:12px;"), "Set margin to 12px in a p rule."),
    conceptLesson("css-06", "Borders", "The border property draws a line around an element.", ".panel { border: 1px solid black; }", "Give .panel a 1px solid black border.", (code) => code.includes(".panel{") && code.includes("border:1pxsolidblack;"), "Set border to 1px solid black."),
    conceptLesson("css-07", "Class selectors", "A class selector starts with a dot and applies styles to matching class attributes.", ".highlight { color: red; }", "Write a rule that makes the text color red for the highlight class.", (code) => code.includes(".highlight{") && code.includes("color:red;"), "Start the selector with .highlight."),
    conceptLesson("css-08", "Flex layouts", "Flexbox arranges children along a row or column when the parent uses display: flex.", ".menu { display: flex; }", "Make the .menu element a flex container.", (code) => code.includes(".menu{") && code.includes("display:flex;"), "Set display to flex on .menu."),
    conceptLesson("css-09", "Rounded corners", "The border-radius property rounds the corners of a box.", ".button { border-radius: 8px; }", "Give .button corners with an 8px radius.", (code) => code.includes(".button{") && code.includes("border-radius:8px;"), "Set border-radius to 8px."),
    conceptLesson("css-10", "Responsive design", "A media query applies styles only when a condition, such as a maximum screen width, is true.", "@media (max-width: 600px) { body { color: black; } }", "Write a media query for screens up to 600px wide that sets body text color to black.", (code) => code.includes("@media(max-width:600px)") && code.includes("body{color:black;}"), "Use @media (max-width: 600px) and put the body rule inside it."),
  ],
  php: [
    introLesson(
      "php",
      "Output with PHP",
      <><p>PHP runs on the server. The <strong>echo</strong> statement sends text into the page response.</p><pre><code>echo "Hello";</code></pre><p>End PHP statements with a semicolon.</p></>,
      <p>Write a PHP statement that outputs the text <strong>Hello</strong>.</p>,
      (code) => code.includes('echo"hello";') || code.includes("echo'hello';"),
      'Use echo with the text "Hello" and finish with a semicolon.'
    ),
    conceptLesson("php-02", "Variables", "PHP variables start with a dollar sign and can store values.", "$name = \"Alex\";", 'Create a variable called $name and assign it the text "Alex".', (code) => code.includes('$name="alex";'), 'Start the variable with $name and assign "Alex".'),
    conceptLesson("php-03", "Numbers", "PHP can store whole numbers in variables and use them in calculations.", "$score = 10;", "Create a variable called $score and assign it the number 10.", (code) => code.includes("$score=10;"), "Assign 10 to $score and end with a semicolon."),
    conceptLesson("php-04", "Joining text", "The dot operator joins strings together in PHP.", '$greeting = "Hi " . $name;', 'Write a statement assigning "Hello " joined with $name to $greeting.', (code) => code.includes('$greeting="hello".$name;'), "Use the dot operator between the two string values."),
    conceptLesson("php-05", "Conditions", "An if statement runs its block only when its condition is true.", 'if ($age >= 18) { echo "Adult"; }', 'Write an if statement that checks whether $age is at least 18 and echoes "Adult".', (code) => code.includes("if($age>=18)") && code.includes('echo"adult";'), "Check $age >= 18 and echo Adult inside braces."),
    conceptLesson("php-06", "Arrays", "An indexed array stores an ordered list of values.", '$colors = ["red", "blue"];', 'Create a $colors array containing "red" and "blue".', (code) => code.includes('$colors=["red","blue"];'), 'Assign an array with both strings to $colors.'),
    conceptLesson("php-07", "Loops", "A foreach loop visits each value in an array.", 'foreach ($colors as $color) { echo $color; }', "Write a foreach loop over $colors using $color and echo each value.", (code) => code.includes("foreach($colorsas$color)") && code.includes("echo$color;"), "Use foreach ($colors as $color) and echo $color inside the block."),
    conceptLesson("php-08", "Functions", "A function packages reusable code that can be called by name.", "function greet() { echo \"Hi\"; }", 'Define a function named greet that echoes "Hi".', (code) => code.includes("functiongreet()") && code.includes('echo"hi";'), "Define greet with parentheses and echo Hi in its body."),
    conceptLesson("php-09", "Function parameters", "Parameters let a function receive values when it is called.", 'function greet($name) { echo $name; }', "Define a greet function with a $name parameter that echoes $name.", (code) => code.includes("functiongreet($name)") && code.includes("echo$name;"), "Put $name in the function parentheses and echo it."),
    conceptLesson("php-10", "Form input", "PHP reads submitted form values from the $_POST array using a field name.", '$name = $_POST["name"];', 'Assign the submitted "name" field from $_POST to $name.', (code) => code.includes('$name=$_post["name"];'), 'Read $_POST["name"] and assign it to $name.'),
  ],
  js: [
    introLesson(
      "js",
      "JavaScript output",
      <><p>JavaScript adds behavior to web pages. <strong>console.log</strong> writes a value to the developer console.</p><pre><code>console.log("Hello");</code></pre></>,
      <p>Write a JavaScript statement that logs <strong>Hello</strong> to the console.</p>,
      (code) => code.includes('console.log("hello");') || code.includes("console.log('hello');"),
      'Call console.log with "Hello" inside the parentheses.'
    ),
    conceptLesson("js-02", "Variables with const", "Use const when a variable binding should not be reassigned.", 'const city = "Riyadh";', 'Declare a constant named city with the value "Riyadh".', (code) => code.includes('constcity="riyadh";'), 'Use const city = "Riyadh";'),
    conceptLesson("js-03", "Changing values", "Use let for a variable whose value needs to change.", "let score = 0;", "Declare a variable named score with let and set it to 0.", (code) => code.includes("letscore=0;"), "Use let score = 0;"),
    conceptLesson("js-04", "Comparisons", "The strict equality operator checks that two values are equal without converting their types.", "if (answer === 42) { console.log(\"Yes\"); }", 'Write an if statement that checks answer === 42 and logs "Yes".', (code) => code.includes("if(answer===42)") && code.includes('console.log("yes")'), "Compare with === and call console.log inside the if block."),
    conceptLesson("js-05", "Arrays", "An array stores an ordered list of values in square brackets.", 'const colors = ["red", "blue"];', 'Create a const array named colors containing "red" and "blue".', (code) => code.includes('constcolors=["red","blue"];'), "Put both strings in an array assigned to colors."),
    conceptLesson("js-06", "Array iteration", "forEach runs a callback once for every value in an array.", "colors.forEach((color) => console.log(color));", "Use colors.forEach to log each color value.", (code) => code.includes("colors.foreach(") && code.includes("console.log(color)"), "Call forEach on colors and log the callback's color."),
    conceptLesson("js-07", "Functions", "A function declaration defines reusable behavior that can be called by name.", "function greet() { console.log(\"Hi\"); }", 'Define a function named greet that logs "Hi".', (code) => code.includes("functiongreet()") && code.includes('console.log("hi")'), "Declare greet with parentheses and log Hi in its body."),
    conceptLesson("js-08", "Function parameters", "Parameters let a function work with values supplied by its caller.", "function greet(name) { return `Hi ${name}`; }", "Define a greet function with a name parameter that returns name.", (code) => code.includes("functiongreet(name)") && code.includes("returnname;"), "Use a name parameter and return name."),
    conceptLesson("js-09", "DOM selection", "document.querySelector finds the first element matching a CSS selector.", 'const title = document.querySelector("h1");', 'Select the first h1 element and store it in a const named title.', (code) => code.includes('consttitle=document.queryselector("h1");'), 'Use document.querySelector("h1") to initialize title.'),
    conceptLesson("js-10", "Events", "An event listener runs a function when an event such as a click occurs.", 'button.addEventListener("click", handleClick);', 'Add a click listener to button that calls handleClick.', (code) => code.includes('button.addeventlistener("click",handleclick);'), 'Call addEventListener with "click" and handleClick.'),
  ],
  java: [
    ...lessons,
    conceptLesson("java-05", "Arithmetic", "Java arithmetic operators can calculate a new value from variables.", "int total = 4 + 3;", "Create an int variable total and assign it 4 plus 3.", (code) => code.includes("inttotal=4+3;"), "Assign the expression 4 + 3 to int total."),
    conceptLesson("java-06", "Else branches", "An else branch runs when the if condition is false.", 'if (age >= 18) { System.out.println("Adult"); } else { System.out.println("Child"); }', 'Write an if/else that prints "Adult" when age >= 18 and otherwise prints "Child".', (code) => code.includes("if(age>=18)") && code.includes('system.out.println("adult")') && code.includes("else") && code.includes('system.out.println("child")'), "Add an else block that prints Child."),
    conceptLesson("java-07", "Methods", "A method groups reusable instructions inside a class.", 'static void greet() { System.out.println("Hi"); }', 'Define a static void method called greet that prints "Hi".', (code) => code.includes("staticvoidgreet()") && code.includes('system.out.println("hi")'), "Declare static void greet() and print Hi inside it."),
    conceptLesson("java-08", "Method parameters", "A method parameter receives a value from the code that calls the method.", "static void greet(String name) { System.out.println(name); }", "Define a static void greet method with a String name parameter that prints name.", (code) => code.includes("staticvoidgreet(stringname)") && code.includes("system.out.println(name)"), "Add the String name parameter and print name."),
    conceptLesson("java-09", "Arrays", "A Java array holds a fixed-size ordered collection of values of one type.", "int[] scores = {10, 20, 30};", "Create an int array called scores containing 10, 20, and 30.", (code) => code.includes("int[]scores={10,20,30};"), "Declare int[] scores and initialize it with all three numbers."),
    conceptLesson("java-10", "Classes and objects", "A class describes a type of object with data and behavior.", "class Dog { String name; }", "Define a class named Dog with a String field named name.", (code) => code.includes("classdog{") && code.includes("stringname;"), "Create class Dog and place String name; inside its braces."),
  ],
};

export const getLessonsForCourse = (courseId) => lessonsByCourse[courseId] || [];
