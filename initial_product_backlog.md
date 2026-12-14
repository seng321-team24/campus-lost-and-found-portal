# CAMPUS LOST AND FOUND PORTAL
## Initial Product Backlog
**Sprint 1 Deliverable | K1-Product Owner**

---

### Project Information

| Item | Details |
| :--- | :--- |
| **Project name** | Campus Lost and Found Portal |
| **Team** | Team 24 |
| **Product Owner / K1** | İrem Köse |

### Team Role Assignment

| Role | Team member | Main responsibility |
| :--- | :--- | :--- |
| **K1-Product Owner** | İrem Köse | Product backlog, requirements prioritization, and stakeholder value |
| **K2-Scrum Master** | Tuğba Kezban Çay | Agile process coordination and team facilitation |
| **K3-Software Architect** | Aslıhan Kaçmaz | System architecture and OpenAPI draft |
| **K4-QA Engineer** | Ceren Torun | Quality assurance, validation, and testing support |
| **K5-DevOps Engineer** | Berra Bayındır | GitHub workflow and development infrastructure |

---

## 1. Product Backlog Overview
The purpose of the initial product backlog is to identify, organize, and prioritize the main features of the Campus Lost and Found Portal. The backlog describes system requirements from the users' perspective and provides a foundation for future development sprints.

The system aims to help university students and staff report lost or found belongings, search for item listings, and view relevant information about missing or found items.

## 2. Product Goal and Initial Sprint Focus
- **Product goal:** Provide a simple and accessible campus platform where students and staff can publish, browse, and search lost-and-found item listings.
- **Suggested initial development focus:** User access, creating lost and found listings, and browsing available listings. The final Sprint 1 development commitment should be confirmed by the whole team during sprint planning.

---

## 3. Epics and Features

| Epic | Features |
| :--- | :--- |
| **User Management** | User registration, login, and profile viewing |
| **Lost Item Management** | Create and manage lost item listings |
| **Found Item Management** | Create and manage found item listings |
| **Search and Discovery** | Search, filter, and notification alerts for item listings |
| **Item Details** | View item descriptions and photos |
| **Listing Management** | View, edit, close, and delete personal listings |
| **Ownership Claims** | Submit, track, and view ownership claims |
| **Approval, Moderation & Audit** | Claim decisions, handover records, moderation, role/category management, and audit logs |

---

## 4. Initial User Stories and Estimates
User stories are written from the perspective of a person who will use the system. Priority and effort values are preliminary planning estimates. Story points represent relative effort and uncertainty, not working hours.

| ID | Epic | User Story | Priority | Effort (points) |
| :--- | :--- | :--- | :--- | :--- |
| **US-01** | User Management | As a user, I want to register so that I can access the platform. | High | 5 |
| **US-02** | User Management | As a registered user, I want to log in so that I can use my account. | High | 3 |
| **US-03** | Lost Item Management | As a user, I want to create a lost item listing so that I can report my missing belongings. | High | 5 |
| **US-04** | Found Item Management | As a user, I want to create a found item listing so that I can inform others about items I have found. | High | 5 |
| **US-05** | Search and Discovery | As a user, I want to view all item listings so that I can find relevant items. | High | 3 |
| **US-06** | Search and Discovery | As a user, I want to search for items by keyword so that I can find specific belongings. | High | 5 |
| **US-07** | Search and Discovery | As a user, I want to filter items by category so that I can narrow down the results. | Medium | 3 |
| **US-08** | Item Details | As a user, I want to view item details so that I can learn more about an item. | High | 2 |
| **US-09** | Item Details | As a user, I want to upload an item photo so that I can help identify the item. | Medium | 3 |
| **US-10** | Listing Management | As a user, I want to view my own listings so that I can manage the items I have reported. | Medium | 3 |
| **US-11** | Ownership Claims | As a user, I want to submit an ownership claim for an item so that I can reclaim my belonging. | High | 5 |
| **US-12** | Ownership Claims | As a user, I want to provide proof details with my ownership claim so that my claim can be verified. | High | 3 |
| **US-13** | Ownership Claims | As a user, I want the system to prevent self-claims on my own listings so that invalid claims are avoided. | Medium | 2 |
| **US-14** | Ownership Claims | As a user, I want the system to prevent duplicate active claims on the same item so that claim states stay consistent. | Medium | 2 |
| **US-15** | Ownership Claims | As a user, I want to track the status of my ownership claims so that I know their progress. | Medium | 3 |
| **US-16** | Ownership Claims | As a user, I want to view my own claim list so that I can review all claims I submitted. | Medium | 3 |
| **US-17** | Ownership Claims | As a listing owner or staff member, I want to view claims submitted for an item so that I can review them. | Medium | 3 |
| **US-18** | Ownership Claims | As a user, I want to manage or review additional claim details so that ownership verification is complete. | Medium | 2 |
| **US-20** | Approval, Moderation & Audit | As a staff member, I want to review claims and decide whether to approve or reject them. | High | 5 |
| **US-21** | Approval, Moderation & Audit | As a staff member, I want to record decision details for ownership claims so that approvals and rejections are traceable. | Medium | 3 |
| **US-22** | Approval, Moderation & Audit | As a staff member, I want to record physical item handover so that returned items are tracked. | High | 3 |
| **US-23** | Approval, Moderation & Audit | As a staff member, I want listing status to transition appropriately upon decision and handover. | Medium | 2 |
| **US-24** | Approval, Moderation & Audit | As a moderator, I want to moderate and remove inappropriate listings so that platform quality is maintained. | Medium | 3 |
| **US-25** | Approval, Moderation & Audit | As a moderator, I want to create and update item categories so that categories stay organized. | Medium | 3 |
| **US-26** | Approval, Moderation & Audit | As a moderator, I want to view users and update their roles so that access privileges are managed. | Medium | 3 |
| **US-27** | Approval, Moderation & Audit | As a moderator, I want to view system audit logs so that privileged actions can be audited. | Medium | 3 |
| **US-28** | Approval, Moderation & Audit | As a moderator, I want to review moderation and audit records so that compliance checks are supported. | Low | 2 |
| **US-29** | Approval, Moderation & Audit | As a moderator, I want to oversee administrative governance actions so that system integrity is preserved. | Low | 2 |
| **US-30** | Listing Management | As a user, I want to edit my listing so that I can keep my reported item details accurate. | Medium | 3 |
| **US-31** | Listing Management | As a user, I want to close my listing so that it is marked as resolved or closed. | Medium | 2 |
| **US-32** | Listing Management | As a user, I want to delete my listing so that I can remove an item report I no longer need. | Medium | 2 |
| **US-40** | Search and Discovery | As a user, I want to filter listings by status or location so that I can narrow down results. | Medium | 3 |
| **US-41** | Search and Discovery | As a user, I want to receive email notifications for relevant listing or claim updates. | Medium | 3 |
| **US-42** | Search and Discovery | As a user, I want notification events to trigger reliably so that I stay informed about updates. | Medium | 2 |
| **US-50** | User Management | As an authenticated user, I want to view my personal profile details so that I can verify my registered information and user role. | Medium | 2 |

---

## 5. Acceptance Criteria

| ID | Acceptance Criteria |
| :--- | :--- |
| **US-01** | The user can enter the required registration information. The system validates the information before creating an account. |
| **US-02** | Registered users can log in with valid credentials. Invalid credentials produce an appropriate error message. |
| **US-03** | Users can enter the item name, description, category, and lost location. Required fields are validated. |
| **US-04** | Users can enter the item name, description, category, and found location. Required fields are validated. |
| **US-05** | The system displays available lost and found listings. |
| **US-06** | Users can search listings using keywords and see relevant results. |
| **US-07** | Users can filter listings according to item categories. |
| **US-08** | Selecting a listing displays its available details. |
| **US-09** | Users can upload an image in an accepted format and within the configured file-size limit. |
| **US-10** | Logged-in users can view the listings they have created. |
| **US-11** | Authenticated users can create a claim on an eligible item with required details. |
| **US-12** | Claim submissions include proof/description details and validate required input fields. |
| **US-13** | Users cannot submit an ownership claim on a listing they own themselves. |
| **US-14** | Duplicate active claims for the same item by the same user are rejected. |
| **US-15** | Authenticated users can view the current status of their submitted claims. |
| **US-16** | Authenticated users can retrieve their own list of claims via the user claims endpoint. |
| **US-17** | Authorized listing owners or staff can retrieve claims associated with a specific item. |
| **US-18** | Additional claim verification details and state checks behave consistently across claim endpoints. |
| **US-20** | Staff users can approve or reject pending ownership claims with proper authorization. |
| **US-21** | Staff claim decisions record decision state and notes/metadata accurately. |
| **US-22** | Staff users can record physical handover for approved claims. |
| **US-23** | Item listing status transitions to closed/resolved when handover or closure rules are met. |
| **US-24** | Moderators can delete/moderate listings with proper role authorization. |
| **US-25** | Moderators can create and update categories via category management endpoints. |
| **US-26** | Moderators can list users and update user roles securely. |
| **US-27** | Moderators can access system audit logs with proper authorization. |
| **US-28** | Audit and moderation records remain consistent and traceable. |
| **US-29** | Privileged administrative operations enforce role-based access control. |
| **US-30** | Authenticated listing owners can update allowed fields of their own listing and receive validation/authorization errors when unauthorized. |
| **US-31** | Authenticated listing owners can close their listing so its status transitions to closed. |
| **US-32** | Authenticated listing owners can delete their own listing and it is no longer listed as active. |
| **US-40** | Users can filter listings by status or location query parameters. |
| **US-41** | Email notification events are dispatched for relevant updates. |
| **US-42** | Notification triggers handle payloads and delivery outcomes cleanly. |
| **US-50** | Authenticated users can retrieve their profile details (`name`, `email`, `role`, registration date) without exposing password hashes. |

---

## 6. Dependencies

| User Story | Dependency |
| :--- | :--- |
| **US-02** | **US-01** - An account must exist before a user can log in. |
| **US-03** | **US-02** - The user must be logged in to create a listing. |
| **US-04** | **US-02** - The user must be logged in to create a listing. |
| **US-06** | **US-05** - Search operates on available listings. |
| **US-07** | **US-05** - Filters are applied to available listings. |
| **US-08** | **US-05** - The user selects an existing listing. |
| **US-09** | **US-03** or **US-04** - A photo is attached to a listing. |
| **US-10** | **US-02** and at least one listing created by the user. |
| **US-11** | **US-02** and **US-08** - User must be authenticated and target an existing item. |
| **US-12** | **US-11** - Claim proof details are submitted with the claim. |
| **US-13** | **US-11** - Evaluated when creating a claim on an item. |
| **US-14** | **US-11** - Evaluated when creating a claim on an item. |
| **US-15** | **US-02** and **US-11** - User views their submitted claims. |
| **US-16** | **US-02** - Authenticated user requests their own claims. |
| **US-17** | **US-02** and **US-11** - Authorized owner/staff views item claims. |
| **US-18** | **US-11** - Depends on claim creation and review flow. |
| **US-20** | **US-02** and **US-17** - Staff reviews existing claims. |
| **US-21** | **US-20** - Linked to staff claim decision. |
| **US-22** | **US-20** - Handover follows an approved claim. |
| **US-23** | **US-20** or **US-22** - Status transition follows decision or handover. |
| **US-24** | **US-02** and **US-05** - Moderator acts on existing listings. |
| **US-25** | **US-02** - Moderator manages categories. |
| **US-26** | **US-02** - Moderator manages users and roles. |
| **US-27** | **US-02** - Moderator views audit logs. |
| **US-28** | **US-27** - Builds on audit log access. |
| **US-29** | **US-25**, **US-26**, or **US-27** - Builds on moderator governance flows. |
| **US-30** | **US-02** and **US-10** - The user must be authenticated and own the listing. |
| **US-31** | **US-02** and **US-10** - The user must be authenticated and own the listing. |
| **US-32** | **US-02** and **US-10** - The user must be authenticated and own the listing. |
| **US-40** | **US-05** - Filter applies to listings. |
| **US-41** | **US-03**, **US-04**, or **US-11** - Triggered by relevant listing or claim events. |
| **US-42** | **US-41** - Extends notification event handling. |
| **US-50** | **US-02** - The user must be authenticated to view their profile. |

---

## 7. Priority and Effort Explanation
- **High:** Essential features required for the main functionality of the system.
- **Medium:** Useful features that improve the user experience but are not essential for the first basic version.
- **Low:** Additional features that may be considered in future development.

**Effort** uses relative story points (for example, 1, 2, 3, 5, and 8). A higher value indicates greater expected effort or uncertainty. The development team should review and agree on these estimates before committing to sprint work.

---

## 8. Backlog Ownership and Maintenance
The Product Owner, **İrem Köse (K1)**, is responsible for maintaining the product backlog, clarifying requirements, and ordering backlog items according to their value and priority. Implementation assignees for individual stories will be confirmed by the development team during sprint planning. The backlog may be updated based on stakeholder feedback, team discussions, and project progress.

---

## 9. Definition of Done
A backlog item can be considered complete when:
- The agreed acceptance criteria are satisfied.
- The implemented functionality has been reviewed.
- Relevant tests pass.
- Identified blocking defects are resolved.
- The change is integrated into the team repository according to the agreed Git workflow.
- Documentation is updated when the change affects documented behavior.

---

## 10. Assumptions and Items for Team Validation
- The primary users are university students and staff.
- The first version focuses on publishing and finding lost-and-found listings; physical item handover is outside the platform's direct control.
- The team should confirm whether registration will use ordinary account credentials or university accounts.
- The team should agree on the allowed item categories, required listing fields, image formats, and maximum image size.
- The listed priorities, story points, and dependencies are initial proposals and should be validated during backlog refinement.

> **Submission note:** This document covers the K1 Product Owner's initial product backlog contribution for Sprint 1.  
> *Campus Lost and Found Portal | Team 24*
