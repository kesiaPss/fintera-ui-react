# seller-contract-search Delta Specs

## MODIFIED Requirements

### Requirement: Seller workspace

The system SHALL provide `/vendedor/clientes`, `/vendedor/cobros` and
`/vendedor/documentos` behind `SellerRoute`, scoped to the contracts the seller
created. The three views SHALL share a tab bar and a search field. The cobros
search SHALL match the client name, project, lot, and the contract guid and
numeric contract id. The documentos search SHALL match the contract guid and
numeric contract id, the client name, project and lot.

#### Scenario: Seller opens the workspace

- **WHEN** a seller opens "Mi espacio"
- **THEN** the clients tab lists the clients from their own contracts
- **AND** the cobros tab lists contracts with an outstanding balance

#### Scenario: Another role opens a seller route

- **WHEN** a role other than admin or seller opens `/vendedor/cobros`
- **THEN** the forbidden page is shown

#### Scenario: Search cobros by contract guid

- **WHEN** the seller types a contract guid (full or partial) in the cobros
  search field
- **THEN** only the contracts whose guid contains that term are listed

#### Scenario: Search cobros by contract number

- **WHEN** the seller types the numeric contract id shown as `#135` in the
  cobros rows
- **THEN** the contract with that id is listed

#### Scenario: Search with the # prefix

- **WHEN** the seller types a term starting with `#` in any workspace tab
- **THEN** one leading `#` is stripped before filtering, so `#135` matches
  the contract with id 135

#### Scenario: Numeric term matches the contract number only

- **WHEN** the cobros or documentos search term is all digits and other
  contracts reference lots containing those digits (e.g. "Lote 005") or hold
  ids containing them (e.g. #15, #156)
- **THEN** only the contract whose id equals the term is listed

#### Scenario: Search documentos by contract guid

- **WHEN** the seller types a contract guid in the documentos search field
- **THEN** only the contracts whose guid contains that term are listed

### Requirement: Documents view

The system SHALL list all of the seller's contracts in the documentos tab,
regardless of status (pending, submitted, approved, signed, closed, cancelled
and rejected), and link each row to the contract detail "Documentos" tab,
where payment receipts are listed.

#### Scenario: Seller reviews documents

- **WHEN** a seller opens the documents tab
- **THEN** each contract links to `/contracts/:guid?tab=documentos`

#### Scenario: Pending and cancelled contracts are listed

- **WHEN** a seller opens `/vendedor/documentos`
- **THEN** contracts in pending or cancelled status are listed with their
  status chip and the statement download action
- **AND** searching the tab by contract number finds them like any other
  contract
