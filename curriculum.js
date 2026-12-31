const owasp = (name) => ({
  title: `OWASP · ${name}`,
  url: `https://cheatsheetseries.owasp.org/cheatsheets/${name.replaceAll(' ', '_')}_Cheat_Sheet.html`,
})

const incidentGuide = {
  title: 'NIST SP 800-61 Rev. 3 · Incident response',
  url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final',
}

export default [
  {
    id: 'network',
    title: 'Network security',
    lessons: [
      {
        title: 'Trust boundaries',
        minutes: 12,
        intro:
          'A request reaches your API from a private address. What does that tell you about the person asking to read a document?',
        sections: [
          {
            title: 'Follow a single request',
            body: 'Draw three boxes for a browser, a gateway and the document service. The browser asks for a document. The gateway checks the sign-in session. The service retrieves the document. Label each connection with the data it carries and who can change it.\n\nA trust boundary is a point where assumptions change. A document ID crosses the first boundary as a user choice. It tells the service which record to look up. It provides no evidence that the user owns that record.',
          },
          {
            title: 'Separate the caller from the user',
            body: 'The service needs evidence for two identities. Which workload delivered the request? On whose behalf is it acting? An authenticated connection can establish the gateway’s identity. A verified user assertion can establish the account behind the request.\n\nFor each read, use trusted membership data to decide whether that account may read that document. A private address by itself answers neither identity question.',
          },
        ],
        example: {
          prompt:
            'A gateway sends the verified account ID 42 and a browser-selected workspace ID 7. Who should decide whether account 42 can list documents in workspace 7?',
          solution:
            'The document service can check the verified account against its current membership records for workspace 7. If membership is missing or cannot be verified, it withholds the list. The gateway’s session check still matters because it established who made the request.',
        },
        questions: [
          {
            prompt: 'Which fact directly supports granting a document read?',
            options: [
              'The request came from a private subnet.',
              'The browser supplied a workspace ID.',
              'A current policy grants the verified account read access to this document.',
              'The user signed in yesterday.',
            ],
            correct: 2,
            hint: 'Look for evidence that ties a specific action to a specific resource.',
            explanation:
              'A current permission links the verified account, the action and the document. Network location, request parameters and a past sign-in each leave that link unresolved.',
          },
          {
            prompt:
              'A thumbnail service receives a request from the gateway to preview a private file. Name the two identities to establish and the resource decision to make.',
            hint: 'Could every gateway user preview every file?',
            explanation:
              'Authenticate the calling gateway and verify the user identity it conveys. Check that the user may preview the requested file in its actual workspace before returning any image. Withhold the preview if either identity or permission is uncertain.',
          },
        ],
        source: {
          title: 'NIST SP 800-207 · Zero trust architecture',
          url: 'https://csrc.nist.gov/pubs/sp/800/207/final',
        },
      },
      {
        title: 'Designing network segments',
        minutes: 10,
        intro:
          'A thumbnail worker needs images and a queue. Should it also have a network path to the billing database?',
        sections: [
          {
            title: 'Start with required flows',
            body: 'A segment groups resources with similar connectivity needs. Describe each required connection by its initiator, destination, transport, port and purpose. For example, a worker might initiate HTTPS connections to an image store on TCP port 443.\n\nBuild a small table of these dependencies before deciding where to place boundaries. Include supporting services such as name resolution and telemetry. Give each rule an owner who can say when it is obsolete.',
          },
          {
            title: 'Check both directions',
            body: 'Ingress rules control traffic entering a boundary. Egress rules control traffic leaving it. A stateful firewall tracks connections and can permit replies without allowing the destination to initiate a fresh connection in reverse.\n\nBegin with connections denied unless explicitly required. Apply application permissions as a second control. A network rule allowing access to a storage endpoint says nothing about which images a worker may read.',
          },
        ],
        example: {
          prompt:
            'An API writes jobs to a managed queue. A worker polls the same queue. Both use HTTPS. Does job delivery require the API to open connections to the worker?',
          solution:
            'No. The API and worker each initiate a connection to the queue. The worker gets jobs in responses to its polls. The design needs the two queue paths and separate rights to send and receive jobs.',
        },
        questions: [
          {
            prompt:
              'Which rule best expresses a web service’s sole dependency on a managed report endpoint over HTTPS?',
            options: [
              'Allow the web service to initiate TCP 443 to the report endpoint.',
              'Allow all applications to reach the report subnet.',
              'Allow the report endpoint to initiate connections to the web service.',
              'Allow the web service to reach every destination over TCP 443.',
            ],
            correct: 0,
            hint: 'Identify the initiator and the narrowest destination.',
            explanation:
              'The first rule names the intended caller, destination and transport. The reverse direction describes a different connection. The two wider rules grant unrelated paths.',
          },
          {
            prompt:
              'A metrics collector polls two services. Each replies over the same connection. Sketch the required paths through a stateful firewall and name a path you would omit.',
            hint: 'Count new connections separately from replies.',
            explanation:
              'Allow the collector to initiate connections to each service’s metrics endpoint on the designated port. Allow established replies. Omit service-to-service access and fresh connections from either service to the collector unless separately justified.',
          },
        ],
        source: owasp('Network Segmentation'),
      },
      {
        title: 'Verifying service identity',
        minutes: 9,
        intro:
          'A deployment moves the reports service to a new address. Its certificate is valid for a different name. Can the client still identify its intended peer?',
        sections: [
          {
            title: 'Choose the expected name first',
            body: 'With HTTPS, a client starts with a service name from a trusted configuration or URL. That name is its reference for identity verification. A DNS lookup supplies an address to contact. Several services can share an address.\n\nThe client’s TLS library validates the certificate chain under its trust policy and checks the expected name against certificate identities. These checks answer different questions. A certificate can have a valid chain and still identify the wrong service.',
          },
          {
            title: 'Treat a mismatch as a deployment issue',
            body: 'Keep standard verification enabled. Check which name the client was configured to contact, which endpoint received the connection and which certificate that endpoint served. Reconcile those facts with the intended service inventory.\n\nInclude a test of the public service name in deployment checks. A health probe that checks only a local process can pass while real clients cannot establish a trusted connection.',
          },
        ],
        example: {
          prompt:
            'A client expects `reports.example`. After migration the endpoint presents a trusted certificate with only `billing.example` in its DNS names.',
          solution:
            'The client should reject the connection. Verify the routing and certificate assignment for the reports endpoint. Resume requests once normal verification succeeds for the original intended name.',
        },
        questions: [
          {
            prompt: 'Where should an HTTPS client get its expected service name?',
            options: [
              'From the first name on the certificate',
              'From the server’s greeting',
              'From another service sharing the address',
              'From the intended URL or trusted configuration',
            ],
            correct: 3,
            hint: 'The client needs an expectation independent of what its peer claims.',
            explanation:
              'A trusted reference name gives the client something independent to compare with the certificate presented by its peer.',
          },
          {
            prompt:
              'An internal readiness probe succeeds but clients report name mismatches. Explain how both observations can be true and propose one release check.',
            hint: 'Does the probe use the same name and route as clients?',
            explanation:
              'The probe may contact the application locally while clients reach a gateway that terminates TLS. Add a check through the normal client route using the expected hostname, standard certificate validation and a harmless readiness endpoint.',
          },
        ],
        source: {
          title: 'RFC 9525 · Service identity in TLS',
          url: 'https://www.rfc-editor.org/rfc/rfc9525.html',
        },
      },
    ],
  },
  {
    id: 'identity',
    title: 'Identity & access',
    lessons: [
      {
        title: 'Authentication and recovery',
        minutes: 10,
        intro:
          'A team rolls out passkeys for administrators. Its support team can still reset an account after a single email. How much assurance does the whole process provide?',
        sections: [
          {
            title: 'Count independent factors',
            body: 'Authentication establishes control of an authenticator associated with an account. Factors include something you know, something you possess and something you are. A password and a memorized answer both rely on knowledge.\n\nA passkey used with local user verification can combine possession with a PIN or biometric check. WebAuthn binds the authentication to the relying party, the service that accepts the sign-in. This gives it phishing resistance that manually entered one-time codes lack.',
          },
          {
            title: 'Include enrollment and recovery',
            body: 'Trace every way a person can register, replace or remove an authenticator. Treat recovery as another path into the account. For elevated roles, plan an independently verified recovery process and record who approved each change.\n\nOffer a backup authenticator before a device is lost. Notify the account owner through an established channel after sensitive changes and give them a way to report unexpected activity.',
          },
        ],
        example: {
          prompt:
            'A maintainer replaces a laptop and still has a registered security key. What is the safer enrollment path?',
          solution:
            'Use the existing key to authenticate through the normal service. Require fresh verification before registering the new authenticator. Confirm it works, retire the obsolete one when appropriate and notify the maintainer of the change.',
        },
        questions: [
          {
            prompt: 'Which pairing clearly uses two different factors?',
            options: [
              'Password and PIN',
              'A registered hardware key and its activation PIN',
              'Two memorized answers',
              'Two passwords from different managers',
            ],
            correct: 1,
            hint: 'Distinguish a physical item from a fact the person knows.',
            explanation:
              'The key provides possession and the PIN provides knowledge. Asking for two memorized values still checks only knowledge.',
          },
          {
            prompt:
              'Sketch an account recovery plan for a small team with privileged access. Include preparation, verification and follow-up.',
            hint: 'Think through the day before and the day after a device loss.',
            explanation:
              'Enroll a separate backup authenticator in advance. If none remains, require a documented identity check and authorized approval before rebinding. Revoke the lost authenticator, review sessions, record the change and notify the account owner through a known channel.',
          },
        ],
        source: {
          title: 'NIST SP 800-63B · Authentication and authenticator management',
          url: 'https://pages.nist.gov/800-63-4/sp800-63b.html',
        },
      },
      {
        title: 'Making permission decisions',
        minutes: 12,
        intro:
          'An editor can publish drafts in one workspace and only read them in another. A single account-wide role loses that distinction.',
        sections: [
          {
            title: 'Write a rule you can test',
            body: 'An authorization decision connects a subject, an action, a resource and relevant context. A role groups permissions for a job. Attributes and relationships narrow where those permissions apply.\n\nFor publishing, require the editor role in the document’s workspace and a document in draft state. Derive the workspace from the stored document. Use current membership records to evaluate the role there.',
          },
          {
            title: 'Test the edges of a grant',
            body: 'Start with a known allowed case. Change one condition at a time and predict whether the result should change. Include missing membership, a different workspace, an archived document and a permission removed during an active session.\n\nEvaluate the rule on every server path that performs the action. If the policy cannot establish a grant, withhold the action. A hidden button alone cannot enforce the rule.',
          },
        ],
        example: {
          prompt:
            'Nia edits in Blue and reads in Green. A draft belongs to Green. The policy permits editors to publish drafts in their own workspace. What is the decision?',
          solution:
            'Deny publication. The document is a draft, but Nia’s role in the document’s workspace is reader. Her editor role in Blue has no bearing on this decision.',
        },
        questions: [
          {
            prompt: 'Which test isolates the effect of the document state?',
            options: [
              'Change the editor and the workspace.',
              'Change the role to reader and archive the draft.',
              'Keep the same editor and workspace and archive the draft.',
              'Publish a draft in a second workspace with another editor.',
            ],
            correct: 2,
            hint: 'Hold the other inputs constant.',
            explanation:
              'Keeping the account, role and workspace fixed makes the change in state the only new reason for denial.',
          },
          {
            prompt:
              'Only a ticket’s assigned reviewer may close it while it is open. Give one expected grant and three distinct expected denials.',
            hint: 'Vary the person, the state and the presence of an assignment.',
            explanation:
              'Grant closure to the assigned reviewer on an open ticket. Deny another reviewer on that ticket, the assigned reviewer on an archived ticket and any reviewer on a ticket with no assignment. Verify the denied cases leave the ticket unchanged.',
          },
        ],
        source: owasp('Authorization'),
      },
      {
        title: 'The lifetime of a session',
        minutes: 9,
        intro:
          'A signed-in browser keeps making requests after a role change. Which decisions must the server revisit?',
        sections: [
          {
            title: 'Separate session state from permission',
            body: 'In a server-managed session, an opaque cookie identifies a record containing the authenticated account and expiry information. The service checks that record before using the account identity. It still needs current authorization for each operation.\n\nRotate the session identifier when authentication or privilege level changes. Use secure cookie settings such as `Secure`, `HttpOnly` and an appropriate `SameSite` policy. Each setting addresses a different browser behavior.',
          },
          {
            title: 'Give the session an ending',
            body: 'An idle timeout limits inactivity. An absolute timeout caps the entire session even if requests keep arriving. Enforce both on the server and require fresh authentication for sensitive actions when policy demands it.\n\nOn logout, invalidate the server-side record and expire the browser cookie. Decide explicitly whether logout affects only this device or all sessions for that account.',
          },
        ],
        example: {
          prompt:
            'A session begins at 09:00. Its idle timeout is 20 minutes, its absolute timeout is two hours and the last accepted request was at 10:52. When must it expire?',
          solution:
            'The idle deadline is 11:12. The absolute deadline is 11:00. The earlier deadline wins, so the server must expire the session by 11:00.',
        },
        questions: [
          {
            prompt: 'What makes a server-managed session unusable immediately after logout?',
            options: [
              'Invalidating the session record on the server',
              'Redirecting to the welcome screen',
              'Closing the visible tab',
              'Updating the navigation menu',
            ],
            correct: 0,
            hint: 'Which component decides whether a session ID is accepted?',
            explanation:
              'The server can reject future requests when the record is invalid. The browser should also clear its cookie, but presentation changes have no effect on server state.',
          },
          {
            prompt:
              'A user loses editing rights at 14:00 but can remain signed in to read. What should happen to an edit submitted at 14:01? Describe a test.',
            hint: 'A valid session establishes the user’s identity. What establishes permission now?',
            explanation:
              'Reject the edit under the current policy. In a controlled test, establish an editing session, remove the role and verify that a subsequent write has no effect while a permitted read still succeeds. Include any authorization caches in the test.',
          },
        ],
        source: owasp('Session Management'),
      },
    ],
  },
  {
    id: 'application',
    title: 'Secure development',
    lessons: [
      {
        title: 'Validation as a contract',
        minutes: 8,
        intro:
          'Two dates can both be perfectly formatted and still describe an impossible booking. A good input contract catches both kinds of error.',
        sections: [
          {
            title: 'Check shape, then meaning',
            body: 'Syntactic validation checks representation. Does a booking contain exactly the expected fields and parse as two real calendar dates? Semantic validation checks the business rule. Does checkout follow arrival, and is the stay within the permitted length?\n\nEnforce the contract on the server. A browser date picker offers useful feedback, but other clients can send the same request.',
          },
          {
            title: 'Name the boundaries',
            body: 'Translate vague constraints into precise limits. If stays may last from 1 through 30 nights, test 0, 1, 30 and 31. Use calendar dates in the property’s time zone so a daylight saving transition does not change the number of nights.',
          },
        ],
        example: {
          prompt:
            'A booking starts on April 3 and ends on April 3. Both dates parse. Is the request valid?',
          solution:
            'No. The date difference is zero nights. Return a field-level message explaining the one-night minimum and leave the booking records unchanged.',
        },
        questions: [
          {
            prompt: 'Which check requires interpreting two fields together?',
            options: [
              'The arrival field exists.',
              'The arrival date uses four digits for the year.',
              'The room count is an integer.',
              'Checkout occurs after arrival.',
            ],
            correct: 3,
            hint: 'Look for a relation between values.',
            explanation:
              'The checkout rule depends on both dates. An independent check of either field cannot establish their ordering.',
          },
          {
            prompt:
              'A workshop accepts 1 to 12 seats per booking, subject to remaining capacity. Give four boundary tests and one case that passes the range check but should fail.',
            hint: 'Try values immediately outside both ends of the range.',
            explanation:
              'With at least 12 seats available, reject 0 and 13 and accept 1 and 12. With only 4 seats left, reject a request for 5. Enforce current capacity when committing the booking so two simultaneous requests cannot both claim the same seat.',
          },
        ],
        source: owasp('Input Validation'),
      },
      {
        title: 'Separating queries from values',
        minutes: 9,
        intro:
          'A bookstore must search for names such as O’Connor without changing the meaning of its database query.',
        sections: [
          {
            title: 'Fix the statement structure',
            body: 'A parameterized query supplies the database with statement structure and data values separately. In a driver using positional placeholders, `SELECT title FROM books WHERE author = ?` has one value slot. Bind the author through the driver’s parameter API.\n\nUse the same approach for numbers, dates and workspace identifiers. A parameter can hold a perfectly valid value that the current account has no right to access, so evaluate authorization separately.',
          },
          {
            title: 'Choose structural options explicitly',
            body: 'A column name or sort direction changes the query structure. For a small set of sort options, map accepted application choices to fixed query fragments written by the developer. Reject unknown choices before executing a query.',
          },
        ],
        example: {
          prompt:
            'A report accepts a year and a sort option of newest or oldest. Which part is a value?',
          solution:
            'Bind the year as a value. Map newest and oldest to two predefined orderings on the report date. Keep the choice of column and direction under application control.',
        },
        questions: [
          {
            prompt: 'Which value belongs in a normal query parameter?',
            options: [
              'The name of a table',
              'A customer’s postal code',
              'The direction of sorting',
              'The name of a column',
            ],
            correct: 1,
            hint: 'Distinguish the information in a row from the grammar of the query.',
            explanation:
              'A postal code is an ordinary data value. The other choices describe how to construct the statement.',
          },
          {
            prompt:
              'Design a task list query for an authenticated workspace member. The user chooses a status and sorts by title or due date. Which inputs are bound and which are selected from fixed structures?',
            hint: 'Include the workspace scope in the design.',
            explanation:
              'Establish membership and bind the authorized workspace ID and validated status as values. Map the sort choice to a predefined title or due-date ordering. Reject unsupported sort choices. Check that the resulting rows all belong to the authorized workspace.',
          },
        ],
        source: owasp('Query Parameterization'),
      },
      {
        title: 'Designing safe errors',
        minutes: 8,
        intro:
          'A document export fails. The user needs a next step, and the on-call engineer needs enough evidence to locate the failure.',
        sections: [
          {
            title: 'Design for two readers',
            body: 'For an expected validation error, tell the user which safe input to correct. For an unexpected failure, return a stable error category and an opaque support reference. Keep internal paths, stack traces and infrastructure details inside restricted diagnostics.',
          },
          {
            title: 'Make failure predictable',
            body: 'Use a central handler to apply the same response policy across routes. Record the reference, operation, time and a sanitized cause. Design a simple fallback in case diagnostic storage is unavailable. A failure in a permission check must leave protected data undisclosed.',
          },
        ],
        example: {
          prompt:
            'The export service cannot reach storage. Draft a response and an internal diagnostic.',
          solution:
            'The response could say “Export unavailable. Try again later or contact support with reference E47.” Internally record E47, the timestamp, the export operation and a storage timeout classification. Omit file contents and credentials.',
        },
        questions: [
          {
            prompt: 'What should connect the user’s error report to an internal event?',
            options: [
              'A short opaque request reference',
              'A full database statement',
              'The user’s session cookie',
              'An internal file path',
            ],
            correct: 0,
            hint: 'Choose something useful for correlation that grants no access.',
            explanation:
              'A request reference allows a support engineer to look up restricted details without disclosing them in the response.',
          },
          {
            prompt:
              'The membership service times out during a document read. Specify the data outcome, the user message and two pieces of diagnostic context.',
            hint: 'Can the service establish permission at this moment?',
            explanation:
              'Withhold the document because authorization is unresolved. Return a temporary unavailability message with a reference. Record that reference, the operation, the time and the membership timeout. Keep document contents out of the event.',
          },
        ],
        source: owasp('Error Handling'),
      },
    ],
  },
  {
    id: 'delivery',
    title: 'Software supply chain',
    lessons: [
      {
        title: 'Inventory a release',
        minutes: 9,
        intro:
          'A library update lands on the main branch. How would you determine which deployed services actually contain that version?',
        sections: [
          {
            title: 'Distinguish intent from contents',
            body: 'A manifest expresses requested dependencies. A lockfile records resolved versions for a particular dependency graph. A software bill of materials, or SBOM, inventories components within a stated scope. A release inventory can include bundled libraries and operating system packages beyond the application manifest.',
          },
          {
            title: 'Connect the inventory to deployment',
            body: 'Generate or inspect the SBOM for the release artifact and associate it with that artifact’s immutable digest. Keep a deployment record mapping each environment to its digest. Look for missing coverage when an inventory excludes a base image or runtime plugin.',
          },
        ],
        example: {
          prompt:
            'The newest build contains library 4.2. Production still points to the digest of last week’s build. Which record answers the production question?',
          solution:
            'Use the SBOM linked to last week’s deployed digest. Confirm it covers the library in question. If coverage is incomplete, record the version as unknown pending confirmation.',
        },
        questions: [
          {
            prompt:
              'A PDF renderer depends on a font library that the application never names directly. What is the font library to the application?',
            options: [
              'A deployment environment',
              'A build identity',
              'A transitive dependency',
              'A release signature',
            ],
            correct: 2,
            hint: 'Count the links between the application and the library.',
            explanation:
              'The dependency passes through the renderer. A direct dependency list alone may omit it.',
          },
          {
            prompt:
              'Two regions run different builds tagged stable. Describe a small inventory table that lets you establish the exact component versions in each.',
            hint: 'A movable label may refer to different artifacts over time.',
            explanation:
              'Record region, service, deployment time and immutable artifact digest. Join the digest to an SBOM with component identifiers, versions, relationships and coverage. Flag any deployment missing an inventory instead of treating it as component-free.',
          },
        ],
        source: {
          title: 'CycloneDX · Software bill of materials',
          url: 'https://cyclonedx.org/capabilities/sbom/',
        },
      },
      {
        title: 'Build isolation',
        minutes: 9,
        intro:
          'A release build works on a shared runner and fails on a clean one. What hidden dependencies could explain the difference?',
        sections: [
          {
            title: 'Find inherited state',
            body: 'A build can silently depend on leftover files, credentials, environment variables or a shared cache. Start each job in an isolated environment with declared tools and inputs. Dispose of temporary state when the job ends.\n\nFor a cache, document who may write, which jobs may read and how the build checks restored content. A fast build should still work when the cache is empty.',
          },
          {
            title: 'Separate test and release authority',
            body: 'A proposed change needs a place to run tests. Publishing a release is a different responsibility. Give the test job only the permissions needed to test. Reserve publishing for a protected workflow with approved inputs and a separate identity.',
          },
        ],
        example: {
          prompt: 'A build expects an image converter installed manually on one runner.',
          solution:
            'Declare the converter and its version in the build environment. Run a clean build to verify that the job no longer depends on that runner’s history.',
        },
        questions: [
          {
            prompt: 'Which change most directly reduces accidental state sharing between builds?',
            options: [
              'Retain every previous workspace.',
              'Increase the runner’s disk size.',
              'Give every job the same publishing identity.',
              'Provision a fresh workspace with declared inputs for each job.',
            ],
            correct: 3,
            hint: 'Which option changes what a job inherits?',
            explanation:
              'A clean workspace removes a major source of hidden inputs. Shared caches and external services still need their own isolation controls.',
          },
          {
            prompt:
              'A team moves from one permanent runner to isolated jobs. Name two things to declare and one privilege to remove from the test job.',
            hint: 'Consider both reproducibility and release authority.',
            explanation:
              'Declare the toolchain version and the resolved dependency set. Specify any required build image and cache policy. Remove package publishing permission from the test job and verify the protected release job can still publish approved builds.',
          },
        ],
        source: {
          title: 'SLSA · Requirements for producing artifacts',
          url: 'https://slsa.dev/spec/v1.2/build-requirements',
        },
      },
      {
        title: 'Reading build provenance',
        minutes: 10,
        intro:
          'A package arrives with a valid signed build record. How do you decide whether this is the build your release policy intended?',
        sections: [
          {
            title: 'Relate a claim to an artifact',
            body: 'Provenance describes how an artifact was produced. It can identify the builder, source revision and build parameters. An artifact digest links those claims to specific bytes. Use a supported verification tool with independently configured trust settings to check the record and the artifact together.',
          },
          {
            title: 'Compare with release policy',
            body: 'A verified statement can accurately describe an unapproved build. Compare the builder, source repository, revision and workflow against your release requirements. Hold the release when required evidence is missing or mismatched. Code review and functional testing remain separate decisions.',
          },
        ],
        example: {
          prompt:
            'A build record matches the package and identifies the expected repository, but names a development builder.',
          solution:
            'If production policy requires the protected release builder, hold promotion. Obtain the artifact produced by the approved workflow and verify that artifact against its own record.',
        },
        questions: [
          {
            prompt: 'What connects a provenance statement to the exact artifact being considered?',
            options: [
              'A friendly release name',
              'The verified subject digest',
              'The package description',
              'The date on the download page',
            ],
            correct: 1,
            hint: 'Which field depends on the bytes themselves?',
            explanation:
              'The subject digest can be checked against the artifact. Names and release dates can be shared by multiple builds.',
          },
          {
            prompt:
              'A release has the expected digest and a verified statement from an approved builder, but the recorded source revision is absent from the approved release list. What should happen?',
            hint: 'Treat each required policy condition independently.',
            explanation:
              'Hold the release, record the revision discrepancy and ask the release owner to reconcile it with the approved source. Build from the approved revision or complete the formal approval process, then verify all conditions before promoting.',
          },
        ],
        source: {
          title: 'SLSA · Verifying artifacts',
          url: 'https://slsa.dev/spec/v1.2/verifying-artifacts',
        },
      },
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud security',
    lessons: [
      {
        title: 'Sharing operational responsibility',
        minutes: 10,
        intro:
          'Your team moves a database from a virtual machine to a managed service. Which items can you take off the operating checklist?',
        sections: [
          {
            title: 'Map the layers',
            body: 'Start with the facility, physical host, virtualization, guest operating system, database engine, network policy, identities and data. Assign an accountable owner for each layer using the service’s documented responsibility model.\n\nOn an AWS EC2 virtual machine, AWS operates the physical infrastructure and virtualization. The customer manages the guest operating system, installed software and security group rules. Managed services can shift some maintenance to the provider.',
          },
          {
            title: 'Keep a way to verify each control',
            body: 'A provider may run maintenance while your team selects a maintenance window, reviews pending changes and verifies application health afterward. Distinguish operating the service from deciding how your organization uses it.\n\nFor every row in the checklist, name the evidence that proves the task occurred. A maintenance event, access review or successful restore exercise answers a more specific question than a service label.',
          },
        ],
        example: {
          prompt:
            'A managed database offers automated backups with a configurable retention period. Who decides how long records must remain recoverable?',
          solution:
            'The organization sets the business requirement. Its service owner configures retention and checks that recovery works within that requirement. The provider operates backup machinery according to the selected service terms.',
        },
        questions: [
          {
            prompt:
              'For an ordinary customer-managed EC2 instance, which task typically belongs to the customer?',
            options: [
              'Applying guest operating system updates',
              'Replacing the host’s power supply',
              'Controlling physical entry to the data center',
              'Maintaining the host hypervisor',
            ],
            correct: 0,
            hint: 'Locate the boundary around the virtual machine.',
            explanation:
              'The customer administers the guest operating system. AWS manages the underlying facilities, physical equipment and virtualization layer.',
          },
          {
            prompt:
              'A team adopts managed object storage for private reports. Draft two customer-owned responsibilities and explain what evidence could verify each.',
            hint: 'Consider who gets access and how long the data should remain.',
            explanation:
              'The team defines access and can review effective permissions against approved reader groups. It sets retention and can inspect lifecycle configuration and deletion reports against policy. The provider’s operation of storage hardware does not settle either decision.',
          },
        ],
        source: {
          title: 'AWS · Shared responsibility model',
          url: 'https://aws.amazon.com/compliance/shared-responsibility-model/',
        },
      },
      {
        title: 'Workload identities',
        minutes: 10,
        intro:
          'A nightly report job reads one folder and writes to another. What should distinguish its cloud identity from a developer’s account?',
        sections: [
          {
            title: 'Name the workload',
            body: 'Give a running service a dedicated identity tied to its environment and job. Use the platform’s role or workload identity mechanism to obtain temporary credentials. This removes the need to copy long-lived personal keys into build images or configuration files.\n\nThere are two decisions to document. Which workload may assume this identity? Which operations may that identity perform, and on which resources?',
          },
          {
            title: 'Scope the complete job',
            body: 'Write down the actual operations. A batch job may need to list an input prefix, read matching objects and create output objects. It may have no need to delete sources, modify access policies or touch production from development.\n\nVerify the policy with representative allowed and denied cases in a test environment. Repeat the review when the job changes responsibilities.',
          },
        ],
        example: {
          prompt:
            'A thumbnail worker gets the exact source object name from a queue and always writes a new thumbnail.',
          solution:
            'Give the worker a role limited to receiving its jobs, reading the designated source objects and writing to the thumbnail location. Listing all storage or changing storage permissions is outside this job’s stated purpose.',
        },
        questions: [
          {
            prompt: 'What is the direct benefit of a dedicated identity per workload?',
            options: [
              'Every job can use the same broad policy.',
              'It guarantees that the job’s output is correct.',
              'Permissions and audit events can be attributed to that workload.',
              'The job no longer needs authorization.',
            ],
            correct: 2,
            hint: 'Imagine investigating a write made by one of ten jobs.',
            explanation:
              'A distinct identity supports tailored permissions and clearer attribution. Temporary credentials still require careful authorization and handling.',
          },
          {
            prompt:
              'A staging importer may read staging inputs and create staging outputs. Define the trust decision, the permissions and one negative test.',
            hint: 'Think about which process receives the identity before deciding what it can do.',
            explanation:
              'Allow only the designated staging runtime to assume the importer role. Grant read access to staging inputs and creation in staging outputs. In a controlled policy test, verify production reads and input deletion are denied. Record results alongside the policy change.',
          },
        ],
        source: {
          title: 'AWS · Security best practices in IAM',
          url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html',
        },
      },
      {
        title: 'Configuration drift',
        minutes: 9,
        intro:
          'An emergency console change restores service. The reviewed infrastructure template still describes yesterday’s settings. What happens at the next deployment?',
        sections: [
          {
            title: 'Compare the intended and actual states',
            body: 'Configuration drift is a difference between the declared state and the running resource. It can result from an approved emergency change, an automated controller or an accidental edit. Record the resource, property, expected value, observed value and observation time before deciding how to reconcile them.',
          },
          {
            title: 'Account for blind spots',
            body: 'A drift report covers only the resources and properties the tool can compare. For example, AWS CloudFormation checks explicitly configured properties on supported resources. An omitted default may fall outside that comparison.\n\nDeclare important settings explicitly where supported. Supplement the comparison with policy checks on effective settings and keep a list of resources outside coverage.',
          },
        ],
        example: {
          prompt:
            'A queue’s retention changed from two days to five after an approved incident decision. The template still says two days.',
          solution:
            'Confirm the current requirement with the owner. If five days is now intended, review the template change and reconcile it through normal deployment. Otherwise plan a safe reversal that accounts for messages older than two days.',
        },
        questions: [
          {
            prompt: 'A report says all checked settings match. What can you conclude?',
            options: [
              'Every cloud resource is compliant.',
              'The compared properties matched the declared state at observation time.',
              'All defaults were checked.',
              'No configuration changes occurred this week.',
            ],
            correct: 1,
            hint: 'Notice the limits of a point-in-time comparison.',
            explanation:
              'The comparison establishes agreement only for covered properties at that point. The declared state itself could still violate policy.',
          },
          {
            prompt:
              'The running application retains logs for 90 days, the template says 30 and the owner is unsure why. Outline a reconciliation that protects existing evidence.',
            hint: 'Shorter retention can have consequences for records already stored.',
            explanation:
              'Record the difference and review change history, retention obligations and active preservation requirements with the owner. Avoid shortening retention until the impact is understood. Approve the intended value, reconcile through the template and verify the resulting policy and retained data.',
          },
        ],
        source: {
          title: 'AWS CloudFormation · Drift detection',
          url: 'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-stack-drift.html',
        },
      },
    ],
  },
  {
    id: 'data',
    title: 'Data protection',
    lessons: [
      {
        title: 'The life of a data field',
        minutes: 9,
        intro:
          'A sign-up form collects a birth date to assign a reading group. Where will that date still exist six months later?',
        sections: [
          {
            title: 'Begin with a purpose',
            body: 'For each field, identify the decision it supports. If a reading group depends only on a broad age range, consider whether the application can collect that range directly. Removing an unnecessary field also removes the need to protect every downstream copy of it.',
          },
          {
            title: 'Trace every copy',
            body: 'Follow the field through the browser, API, database, analytics events, exports, logs and backups. For each copy, record the owner, permitted users, retention rule and deletion behavior. Derived values may still reveal information about a person.\n\nGive deletion a verification step. A record removed from the main database may remain in a search index or an exported report. Document how expired records are handled when restoring older backups.',
          },
        ],
        example: {
          prompt:
            'A shipping service needs a delivery address. Its weekly operations chart counts packages by region. Should the chart’s dataset include street addresses?',
          solution:
            'Use the required regional grouping and counts. Keep detailed addresses within the shipping workflow subject to its retention rules. Review small groups for possible identification before sharing the chart.',
        },
        questions: [
          {
            prompt:
              'Which design most directly minimizes data collection for a newsletter that sends the same content to everyone?',
            options: [
              'Encrypt the reader’s home address.',
              'Store the reader’s birthday in a second table.',
              'Keep the reader’s phone number for five days.',
              'Collect the delivery email and necessary subscription records.',
            ],
            correct: 3,
            hint: 'Which fields does delivery actually require?',
            explanation:
              'Collecting only information needed to manage the subscription avoids additional copies of unnecessary personal information.',
          },
          {
            prompt:
              'A support system removes a customer’s phone number from the main record. Name three places to check for remaining copies and propose a verification step.',
            hint: 'Trace both live features and historical records.',
            explanation:
              'Check search indexes, support exports and diagnostic logs. Use a synthetic record in a controlled test to verify removal or redaction after the expected processing period. Separately document the backup expiry and restore procedure for deleted records.',
          },
        ],
        source: {
          title: 'NIST · Privacy Framework',
          url: 'https://www.nist.gov/privacy-framework',
        },
      },
      {
        title: 'Protection at rest',
        minutes: 10,
        intro:
          'A storage dashboard shows encryption enabled. Can every authorized application reader still see the records in clear text?',
        sections: [
          {
            title: 'Identify the decryption point',
            body: 'Storage encryption protects persisted data within a particular threat model. A managed storage service may decrypt data automatically for an authorized read. In that case the service’s read permissions still determine who receives the contents.\n\nApplication-level encryption can move the decryption decision to a narrower component. It also changes search, indexing, recovery and key-management requirements. Choose the layer based on which systems should see clear text.',
          },
          {
            title: 'Separate duties around keys',
            body: 'Use established libraries and managed key services. Document who can administer key policy, who may use a key to decrypt and who reviews those events. Restrict each permission to its purpose.\n\nInclude access to the required key versions in recovery planning. A successfully restored encrypted backup is useful only when the authorized recovery process can read it.',
          },
        ],
        example: {
          prompt:
            'Operations staff need object sizes and creation dates for billing. They have no business need for document contents.',
          solution:
            'Provide a metadata report with the required fields. Keep content reads and any application decryption permissions with the document service. Verify the operations role can complete billing without accessing the documents.',
        },
        questions: [
          {
            prompt:
              'Which question best tests whether encryption at rest meets a confidentiality requirement?',
            options: [
              'Which component decrypts the data, and who may ask it to do so?',
              'How many disks store the data?',
              'How frequently does the dashboard refresh?',
              'How many filenames end with a document extension?',
            ],
            correct: 0,
            hint: 'Find the point where clear text becomes available.',
            explanation:
              'The path to decryption and its authorization policy determine which readers receive clear text. Encryption status alone omits this information.',
          },
          {
            prompt:
              'An archive contains data written before and after a managed key rotation. Describe a recovery test that covers both periods.',
            hint: 'What can go wrong if a test uses only yesterday’s files?',
            explanation:
              'Restore known test records from both periods into an isolated recovery environment. Use the intended recovery role and managed service to read and validate each record. Confirm historical key access works under policy, record the result and remove temporary copies under the recovery procedure.',
          },
        ],
        source: owasp('Cryptographic Storage'),
      },
      {
        title: 'Recovery objectives',
        minutes: 12,
        intro:
          'A backup completes every hour. Your team promises to lose at most 15 minutes of orders and resume service within two hours. Can the current plan support both promises?',
        sections: [
          {
            title: 'Measure two intervals',
            body: 'A recovery point objective (RPO) is the maximum acceptable loss of recent data expressed as time. A recovery time objective (RTO) is the target time to restore service after a disruption. They answer different questions.\n\nFor a disruption at time $t_d$, a usable recovery point at $t_p$ and validated service restoration at $t_r$, the observed intervals are\n\n$$\\text{data gap}=t_d-t_p,\\qquad\\text{downtime}=t_r-t_d.$$',
          },
          {
            title: 'Test the actual service',
            body: 'Hourly snapshots alone can leave a gap approaching an hour even when every snapshot succeeds. A tighter recovery point may require more frequent copies or continuous records of changes.\n\nMeasure the time to obtain access, restore data, reconnect dependencies and validate critical workflows. Finishing a file transfer is only one milestone in service recovery.',
          },
        ],
        example: {
          prompt:
            'Service stops at 10:40. The latest usable data is from 10:30. A validated checkout succeeds at 12:20. Did the team meet a 15-minute RPO and two-hour RTO?',
          solution:
            'The data gap was 10 minutes. Downtime was 100 minutes. Both are within their targets in this exercise. Repeat under different failure timings to assess the broader plan.',
        },
        questions: [
          {
            prompt:
              'A service stops at 16:00, restores data from 15:35 and returns at 16:40. The targets are a 15-minute RPO and 60-minute RTO. Which target was missed?',
            options: ['Only RTO', 'Both targets', 'Only RPO', 'Neither target'],
            correct: 2,
            hint: 'Compare the 25-minute data gap and 40-minute outage separately.',
            explanation:
              'The data gap exceeded 15 minutes. The return to service took less than the 60-minute allowance.',
          },
          {
            prompt:
              'A restore drill meets its RPO but exceeds its RTO by 35 minutes. Most time went into provisioning a replacement environment. Suggest an improvement and a way to evaluate it.',
            hint: 'Aim at the slow stage of the recovery process.',
            explanation:
              'Prepare and test an automated environment template with the required roles, networking and dependencies. Repeat the same drill and time each stage through validated service. Confirm the shorter recovery still preserves the required data point.',
          },
        ],
        source: {
          title: 'AWS Well-Architected · Recovery objectives',
          url: 'https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_objective_defined_recovery.html',
        },
      },
    ],
  },
  {
    id: 'detection',
    title: 'Logs & detection',
    lessons: [
      {
        title: 'Design an audit event',
        minutes: 10,
        intro:
          'A teammate asks who changed a document’s sharing settings yesterday. What would your logs need to contain for a reliable answer?',
        sections: [
          {
            title: 'Start with the question',
            body: 'An audit event should make an important action reconstructable. Record when it happened, the verified actor, the operation, the target, the outcome and a correlation ID. Include the service and environment so events from different deployments remain distinguishable.\n\nKeep a consistent vocabulary. If one service records `granted` and another records `success`, an analyst needs to know whether both mean permission was granted or the operation actually completed.',
          },
          {
            title: 'Minimize the payload',
            body: 'Prefer a defined list of structured fields to a copy of an entire request. Exclude passwords, tokens and document text. Use stable internal references when they meet the investigation need and restrict access to the logs themselves.\n\nDistinguish when an event happened from when it arrived. An ingestion delay can otherwise make sequential operations appear out of order.',
          },
        ],
        example: {
          prompt:
            'A user changed a report from private to workspace-visible. What would an audit reviewer need?',
          solution:
            'Record the event time in UTC, service, environment, actor ID, report ID, operation, previous and new visibility categories, outcome and request reference. The report body and session cookie serve no purpose in this event.',
        },
        questions: [
          {
            prompt:
              'Which field helps connect one request across several services without passing a session secret into the logs?',
            options: [
              'The raw authorization header',
              'A dedicated correlation ID',
              'The document contents',
              'The user’s password',
            ],
            correct: 1,
            hint: 'Choose a reference with no authentication power.',
            explanation:
              'A dedicated correlation ID lets each service record its part of the same request. Credentials and content would unnecessarily expand access to sensitive data.',
          },
          {
            prompt:
              'Design a denied export event. Name at least six fields, two fields to exclude and one way to test the resulting log.',
            hint: 'Could an investigator distinguish a denied attempt from a successful download?',
            explanation:
              'Include event time, actor ID if verified, report ID, export operation, denied outcome, a reason category, service and correlation ID. Omit access tokens and report contents. Exercise a denied export using synthetic data and verify the event has the expected fields and contains no sensitive payload.',
          },
        ],
        source: owasp('Logging'),
      },
      {
        title: 'Measure an alert rule',
        minutes: 12,
        intro:
          'A dashboard reports 99% accuracy, yet the team spends most of its day dismissing alerts. How can both observations be true?',
        sections: [
          {
            title: 'Use the right denominator',
            body: 'A true positive (TP) is a correctly flagged case. A false positive (FP) is a benign case flagged for review. A false negative (FN) is a relevant case the rule missed.\n\n$$\\text{Precision}=\\frac{TP}{TP+FP}\\qquad\\text{Recall}=\\frac{TP}{TP+FN}$$\n\nPrecision asks how often an alert is relevant. Recall asks how often a relevant case triggers an alert. To estimate recall you need a source of labels that includes cases the rule missed.',
          },
          {
            title: 'Account for rare events',
            body: 'Suppose 10 of 1,000 events require action. A rule that flags nothing classifies 990 events correctly, giving 99% accuracy and zero recall. Its precision is undefined because it emitted no alerts.\n\nCompare candidate rules on the same labeled time window. Consider case severity and analyst review capacity alongside the two rates.',
          },
        ],
        example: {
          prompt:
            'A rule flags 50 cases. Review confirms that 20 were relevant. An independent check identifies five additional relevant cases the rule missed.',
          solution:
            'There are 20 true positives, 30 false positives and five false negatives. Precision is $20/50=40\\%$. Recall is $20/25=80\\%$. The rule finds most relevant cases in this sample, but most alerts are benign.',
        },
        questions: [
          {
            prompt:
              'Out of 40 alerts, 30 were relevant. An independent review finds 50 relevant cases overall. What is the rule’s recall?',
            options: ['75%', '80%', '40%', '60%'],
            correct: 3,
            hint: 'Use all relevant cases as the denominator.',
            explanation:
              'The rule identified 30 of 50 relevant cases, or 60%. Dividing 30 by 40 instead would give the precision.',
          },
          {
            prompt:
              'Rule A produces 18 true positives, 42 false positives and 2 false negatives. Rule B produces 15, 10 and 5 respectively. Calculate both rates and explain a tradeoff.',
            hint: 'Each rule is evaluated against the same 20 relevant cases.',
            explanation:
              'A has $18/60=30\\%$ precision and $18/20=90\\%$ recall. B has $15/25=60\\%$ precision and $15/20=75\\%$ recall. B reduces review volume from 60 to 25 alerts but misses three more relevant cases. Inspect the impact of those cases before choosing.',
          },
        ],
        source: {
          title: 'Google · Accuracy, precision and recall',
          url: 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall',
        },
      },
      {
        title: 'Triage with a timeline',
        minutes: 10,
        intro:
          'An alert reports a sudden burst of exports. A scheduled monthly report also ran this morning. How would you test that explanation?',
        sections: [
          {
            title: 'Write a falsifiable explanation',
            body: 'Turn a plausible story into predictions. If the monthly job caused the burst, its run ID, service identity, target datasets and expected window should match the export records. Write down a competing explanation, such as a manual export, and the evidence that would distinguish it.',
          },
          {
            title: 'Reconcile clocks and gaps',
            body: 'Normalize timestamps to a shared zone, retain the originals and mark uncertain clock offsets. Join on request or job references where possible. A coincident timestamp is a weaker link than a matching run identifier.\n\nSeparate confirmed events, plausible inferences and missing evidence. Escalate high-impact uncertainty under the response plan even if some logs have yet to arrive.',
          },
        ],
        example: {
          prompt:
            'The scheduler recorded run J9 at 08:00 UTC. Of 40 successful exports, 37 name J9 and three use a separate identity with no run reference.',
          solution:
            'The scheduled job supports an explanation for 37 exports if the targets and volume also match. Keep the remaining three open. Identify the account, authorization and destinations for those records before assigning a cause.',
        },
        questions: [
          {
            prompt: 'Which evidence most strongly ties an export to the expected scheduled job?',
            options: [
              'A matching trusted run ID, workload identity and expected dataset',
              'It happened on the same day.',
              'An engineer remembers seeing an export.',
              'It appeared near another event in the dashboard.',
            ],
            correct: 0,
            hint: 'Look for an explicit link supported by independent fields.',
            explanation:
              'A run reference combined with identity and target agreement directly supports the scheduled-job explanation. Time proximity alone cannot establish the relationship.',
          },
          {
            prompt:
              'A scheduler logs a job at 11:00 UTC. The storage log shows a write at 11:03 UTC, received at 11:20. Explain the timeline and name two facts needed before linking the events.',
            hint: 'Separate occurrence from collection.',
            explanation:
              'The recorded write occurred three minutes after the scheduler entry and arrived 17 minutes after it occurred. Check time synchronization, then compare trusted job or request IDs and the writer identity against the job. The expected destination provides a further check.',
          },
        ],
        source: incidentGuide,
      },
    ],
  },
  {
    id: 'response',
    title: 'Incident response',
    lessons: [
      {
        title: 'Scope an incident',
        minutes: 10,
        intro:
          'A workspace owner reports that a private report appeared in a shared folder. What can you say with confidence in the first update?',
        sections: [
          {
            title: 'Separate exposure from access',
            body: 'A sharing change can establish that a group could access a file. A successful read event can establish that a service returned it. A person’s use of the contents is a further question. Keep those claims separate.\n\nStart a timeline with the report, the earliest confirmed change, the affected resources and the relevant identities. Record where each fact came from and note gaps in coverage.',
          },
          {
            title: 'Assign decisions and updates',
            body: 'Use the organization’s incident criteria to assess sensitivity, scope, duration and ongoing impact. Name a coordinator, a technical lead and a person responsible for updates. Route sensitive evidence through restricted channels.\n\nEach update should include what is known, what is uncertain, what action is underway and when the next update is expected. Involve the appropriate privacy or legal owner when the incident may require notification.',
          },
        ],
        example: {
          prompt:
            'At 09:20, logs show a report became workspace-visible at 09:05. Read logs arrive up to 30 minutes late. Draft a status update.',
          solution:
            '“One report became workspace-visible at 09:05 UTC. We are restoring the intended sharing setting and checking related reports. Read activity remains unconfirmed because those logs can arrive late. The incident lead will update the team by 09:50 UTC.”',
        },
        questions: [
          {
            prompt:
              'Which claim is justified by a single confirmed event changing file visibility to workspace-wide?',
            options: [
              'Every member opened the file.',
              'Nobody accessed the file.',
              'The file’s sharing setting changed.',
              'The change was deliberate.',
            ],
            correct: 2,
            hint: 'Consider exactly what that event records.',
            explanation:
              'The event proves the configuration change. It provides no direct evidence about intent or subsequent reads.',
          },
          {
            prompt:
              'A teammate reports five affected reports. Logs confirm two sharing changes, and the rest of the log window is delayed. Write a two-sentence update with a next step.',
            hint: 'Distinguish reported and confirmed scope.',
            explanation:
              '“A teammate flagged five reports, and we have confirmed sharing changes on two so far. The response lead is checking current permissions on all five while we wait for the remaining logs and will share an updated scope at 14:30 UTC.”',
          },
        ],
        source: incidentGuide,
      },
      {
        title: 'Containment and evidence',
        minutes: 11,
        intro:
          'One export workflow is writing reports to an unintended destination. The rest of the application still serves customers. How narrow can the response be?',
        sections: [
          {
            title: 'Choose a proportionate control',
            body: 'Containment limits ongoing harm while the team determines the cause. Compare candidate actions by how quickly they reduce exposure, their impact on legitimate work, their reversibility and how you will verify success.\n\nFollow the response plan and use authorized operators. If pausing the affected workflow stops the writes, other functions may continue. Define a condition for expanding containment when the first action is insufficient.',
          },
          {
            title: 'Preserve the decision record',
            body: 'Record the observed state, action, actor, timestamp and reason. Preserve relevant logs and configuration versions under the approved evidence-handling process. Limit access and keep a record of collection and transfers.\n\nCollect context in parallel when possible. An urgent need to stop harm can take precedence over collecting a perfect snapshot. Document any evidence gaps the action creates.',
          },
        ],
        example: {
          prompt:
            'A single scheduled export is misrouted. The coordinator approves pausing it. What evidence would show that containment is working?',
          solution:
            'Confirm the job is paused, account for queued or in-progress runs and inspect destination write records over the expected run interval. Check that monitoring is still reporting and that unrelated workflows remain healthy.',
        },
        questions: [
          {
            prompt: 'What best demonstrates that containment succeeded?',
            options: [
              'The incident ticket has an owner.',
              'Independent telemetry confirms unwanted writes have stopped while expected work continues.',
              'A change request was submitted.',
              'The team agreed on a likely cause.',
            ],
            correct: 1,
            hint: 'Distinguish performing a step from measuring its effect.',
            explanation:
              'Independent observations show whether the harmful behavior stopped and whether the control disrupted other functions. An approval or hypothesis alone cannot establish either outcome.',
          },
          {
            prompt:
              'An affected batch job has been paused, but queued tasks may still run. Outline a safe verification plan and an escalation condition.',
            hint: 'Consider work already accepted before the pause.',
            explanation:
              'Have an authorized responder check active work, queue depth and destination records while preserving relevant evidence. Confirm telemetry freshness and observe through the expected processing delay. If writes continue or another workflow is involved, escalate to the incident lead for broader approved containment.',
          },
        ],
        source: incidentGuide,
      },
      {
        title: 'Return to service',
        minutes: 12,
        intro:
          'The configuration has been fixed and the alert is quiet. What evidence should the incident lead require before restoring normal traffic?',
        sections: [
          {
            title: 'Set recovery criteria',
            body: 'Define the required conditions before reopening. Confirm the cause has been addressed, verify the integrity of the restored state and exercise the critical workflow with safe test data. Check both the intended result and the absence of the previously observed harm.\n\nWhere practical, restore service in stages. Give each stage a named owner, an observation period and a reason to pause or roll back. Check telemetry independently so a silent monitoring failure cannot masquerade as recovery.',
          },
          {
            title: 'Turn findings into durable changes',
            body: 'Reconstruct the timeline from detection through containment and recovery. Identify what allowed the incident, what delayed recognition and what helped responders. Assign each improvement an owner, a due date and a testable outcome.\n\nSchedule a repeat exercise. A useful outcome might be that the next misconfigured test export is rejected before delivery and a reviewer receives enough context to explain why.',
          },
        ],
        example: {
          prompt:
            'A corrected export workflow is ready to resume. How would you stage the first run?',
          solution:
            'Use a synthetic report and an approved test destination. Confirm the expected recipient can read it, the former destination received no copy and the audit trail is complete. Resume a limited batch under observation, with a named operator authorized to pause if the discrepancy recurs.',
        },
        questions: [
          {
            prompt: 'Which follow-up action has a measurable completion condition?',
            options: [
              'Improve export safety.',
              'Ask everyone to be careful.',
              'Discuss the incident at some point.',
              'By Friday, the reporting team will add a test that rejects unapproved destinations and records the decision.',
            ],
            correct: 3,
            hint: 'Look for ownership, a time frame and an observable result.',
            explanation:
              'The reporting team can demonstrate the specified behavior in a repeatable test by the agreed date. The other proposals leave success undefined.',
          },
          {
            prompt:
              'Prepare a short recovery checklist for a restored document service. Include data integrity, authorization, monitoring, a rollback trigger and a follow-up owner.',
            hint: 'Think like a reviewer deciding whether to release the next batch of traffic.',
            explanation:
              'Validate representative documents against trusted recovery records. Confirm permitted readers succeed and out-of-scope reads are denied. Check fresh audit events and service health during a staged return. Pause or roll back if permissions or data diverge. Assign the service owner a dated regression test and review the result in a follow-up exercise.',
          },
        ],
        source: incidentGuide,
      },
    ],
  },
]
