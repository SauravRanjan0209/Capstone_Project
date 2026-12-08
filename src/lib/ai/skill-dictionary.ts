// ============================================================================
// Skill dictionary for the built-in fallback analyzer.
// Used when both the LLM and the Python model service are unavailable.
// ============================================================================

export type SkillCategory = 'Languages' | 'Frontend' | 'Backend' | 'Mobile' | 'Data/ML' | 'Cloud/DevOps' | 'Database' | 'Testing' | 'Tools' | 'Soft Skills' | 'Other'

export const SKILL_DICTIONARY: string[] = [
  // Languages
  'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP',
  'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB', 'Perl', 'Dart', 'Elixir', 'Clojure', 'Haskell',
  'SQL', 'PL/SQL', 'Bash', 'PowerShell', 'Lua', 'Objective-C', 'Groovy',
  // Frontend
  'React', 'Next.js', 'Vue', 'Vue.js', 'Nuxt', 'Angular', 'Svelte', 'SvelteKit',
  'Redux', 'MobX', 'Zustand', 'Ember', 'Backbone', 'jQuery', 'HTML', 'HTML5', 'CSS', 'CSS3',
  'Tailwind CSS', 'Bootstrap', 'Material UI', 'Chakra UI', 'Sass', 'SCSS', 'Less',
  'Webpack', 'Vite', 'Rollup', 'Parcel', 'Babel', 'ESLint', 'Prettier',
  // Backend
  'Node.js', 'Express', 'Express.js', 'NestJS', 'Fastify', 'Koa', 'Django', 'Flask', 'FastAPI',
  'Spring Boot', 'Spring', 'Hibernate', 'JUnit', 'Maven', 'Gradle',
  'Rails', 'Sinatra', 'Laravel', 'Symfony', 'CodeIgniter', 'CakePHP',
  'ASP.NET', '.NET Core', 'ASP.NET MVC', 'Entity Framework',
  'Gin', 'Echo', 'Fiber', 'Actix', 'Rocket',
  // Mobile
  'Flutter', 'React Native', 'Ionic', 'Xamarin', 'NativeScript',
  'Android', 'iOS', 'SwiftUI', 'Jetpack Compose', 'UIKit',
  // Data / ML
  'Machine Learning', 'Deep Learning', 'NLP', 'Natural Language Processing', 'Computer Vision',
  'Reinforcement Learning', 'Data Analysis', 'Data Science',
  'TensorFlow', 'PyTorch', 'Keras', 'scikit-learn', 'Pandas', 'NumPy', 'SciPy',
  'Matplotlib', 'Seaborn', 'Plotly', 'Bokeh', 'Dash',
  'XGBoost', 'LightGBM', 'CatBoost', 'spaCy', 'NLTK', 'Hugging Face', 'Transformers',
  'OpenCV', 'PIL', 'scikit-image', 'TensorBoard', 'MLflow', 'Kubeflow', 'Airflow',
  'Spark', 'PySpark', 'Databricks', 'Hadoop', 'Hive', 'Presto', 'Trino', 'Dask',
  // Cloud / DevOps
  'AWS', 'Azure', 'GCP', 'Google Cloud', 'Firebase', 'Vercel', 'Netlify', 'Heroku',
  'Docker', 'Kubernetes', 'K8s', 'Helm', 'Istio', 'Terraform', 'Ansible', 'Puppet', 'Chef',
  'Jenkins', 'GitLab CI', 'GitHub Actions', 'CircleCI', 'Travis CI', 'Bamboo', 'TeamCity',
  'ArgoCD', 'Spinnaker', 'Prometheus', 'Grafana', 'Datadog', 'New Relic', 'Splunk',
  'Linux', 'Unix', 'Shell', 'Nginx', 'Apache', 'HAProxy', 'Consul', 'Vault',
  'CI/CD', 'DevOps', 'SRE',
  // Databases
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Cassandra', 'DynamoDB', 'Firestore',
  'Elasticsearch', 'Neo4j', 'SQLite', 'Oracle', 'SQL Server', 'MariaDB', 'CouchDB',
  'InfluxDB', 'TimescaleDB', 'Snowflake', 'BigQuery', 'Redshift',
  // Messaging / Streaming
  'Kafka', 'RabbitMQ', 'ActiveMQ', 'Pulsar', 'NATS', 'Celery', 'Sidekiq',
  // Testing
  'TestNG', 'Mockito', 'PyTest', 'pytest', 'Unittest', 'Jest', 'Vitest',
  'Mocha', 'Chai', 'Sinon', 'Cypress', 'Playwright', 'Selenium', 'Appium', 'Detox',
  'Robot Framework', 'Cucumber', 'Allure', 'TestCafe', 'Testing Library',
  // Security
  'OWASP', 'Burp Suite', 'Metasploit', 'Nmap', 'Wireshark', 'Nessus', 'Snort',
  'Penetration Testing', 'Vulnerability Assessment', 'SIEM', 'SOAR', 'IAM',
  'Cybersecurity', 'Information Security',
  // Tools / Other
  'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Jira', 'Confluence', 'Slack', 'Notion',
  'Figma', 'Sketch', 'Adobe XD', 'Photoshop', 'Illustrator', 'InDesign',
  'REST', 'RESTful APIs', 'REST APIs', 'GraphQL', 'gRPC', 'WebSocket', 'SOAP',
  'Microservices', 'SOA',
  'Agile', 'Scrum', 'Kanban', 'SAFe', 'TDD', 'BDD',
  // Soft skills
  'Communication', 'Leadership', 'Teamwork', 'Project Management',
  'Critical Thinking', 'Problem Solving', 'Time Management', 'Adaptability',
  'Creativity', 'Collaboration', 'Mentoring',
  // Blockchain / Web3
  'Solidity', 'Web3.js', 'Ethers.js', 'Hardhat', 'Truffle', 'Ganache', 'IPFS',
  'Smart Contracts', 'Ethereum', 'Polygon', 'Solana', 'Blockchain',
  // IoT / Embedded
  'Arduino', 'Raspberry Pi', 'ESP32', 'MQTT', 'Embedded C', 'RTOS', 'FreeRTOS',
  'IoT',
  // Game dev
  'Unity', 'Unreal Engine', 'Godot', 'Cocos2d', 'Phaser', 'DirectX', 'OpenGL', 'Vulkan',
  'Game Development',
]

export const SKILL_CATEGORIES: Record<SkillCategory, string[]> = {
  Languages: ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'R', 'SQL', 'Bash', 'Dart', 'HTML', 'CSS', 'C'],
  Frontend: ['React', 'Next.js', 'Vue', 'Vue.js', 'Angular', 'Svelte', 'Redux', 'Tailwind CSS', 'Bootstrap', 'Sass', 'SCSS', 'Webpack', 'Vite', 'jQuery'],
  Backend: ['Node.js', 'Express', 'Express.js', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Rails', 'Laravel', 'ASP.NET', '.NET Core', 'Gin', 'Echo'],
  Mobile: ['Flutter', 'React Native', 'Ionic', 'Android', 'iOS', 'SwiftUI'],
  'Data/ML': ['Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'TensorFlow', 'PyTorch', 'Keras', 'scikit-learn', 'Pandas', 'NumPy', 'XGBoost', 'Spark', 'PySpark'],
  'Cloud/DevOps': ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'CI/CD', 'Ansible', 'Prometheus', 'Grafana', 'Linux', 'Nginx', 'DevOps', 'SRE'],
  Database: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Cassandra', 'DynamoDB', 'Elasticsearch', 'Neo4j', 'SQLite', 'Oracle', 'Snowflake', 'BigQuery'],
  Testing: ['JUnit', 'pytest', 'Jest', 'Mocha', 'Cypress', 'Playwright', 'Selenium', 'Cucumber'],
  Tools: ['Git', 'GitHub', 'GitLab', 'Jira', 'Confluence', 'Figma', 'REST', 'RESTful APIs', 'REST APIs', 'GraphQL', 'Microservices'],
  'Soft Skills': ['Communication', 'Leadership', 'Teamwork', 'Project Management', 'Critical Thinking', 'Problem Solving', 'Agile', 'Scrum', 'Mentoring'],
  Other: [],
}
