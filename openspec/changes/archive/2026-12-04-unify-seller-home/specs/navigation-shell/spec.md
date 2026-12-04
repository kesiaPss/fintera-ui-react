## ADDED Requirements

### Requirement: Seller navigation without Mi enlace

The seller navigation SHALL contain: Inicio (Mi día), Clientes, Cobros,
Comisiones and Documentos. It SHALL NOT contain a "Mi enlace" item; referral
link data SHALL be reachable from the unified seller home.

#### Scenario: Seller opens the sidebar

- **WHEN** an authenticated seller opens the app
- **THEN** the sidebar shows Inicio, Clientes, Cobros, Comisiones and
  Documentos, with no "Mi enlace" item

### Requirement: Retired referral route

The dedicated referral screen route (`/vendedor/enlace`) SHALL be removed.
Requests to it SHALL redirect to the seller home.

#### Scenario: Seller visits the retired route

- **WHEN** a seller opens `/vendedor/enlace`
- **THEN** the app redirects to the unified seller home
