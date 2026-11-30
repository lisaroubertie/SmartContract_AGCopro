
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract CoproprieteToken is ERC20, AccessControl {

    bytes32 public constant SYNDIC_ROLE =
        keccak256("SYNDIC_ROLE");

    mapping(address => bool) public whitelist;
    mapping(address => uint256) public tantiemes;

    address public voteContract;

    constructor() ERC20("Copropriete Token", "CPT") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SYNDIC_ROLE, msg.sender);
    }

    // Un jeton représente un tantième entier
    function decimals() public pure override returns (uint8) {
        return 0;
    }

    // Enregistrer le contrat de vote comme destinataire autorisé
    function setVoteContract(address _voteContract)
        external onlyRole(SYNDIC_ROLE)
    {
        require(_voteContract != address(0), "Invalid address");
        require(voteContract == address(0), "Already configured");

        voteContract = _voteContract;
    }

    // Ajouter un copropriétaire et distribuer ses jetons
    function ajouterCoproprietaire(
        address coproprietaire,
        uint256 nombreTantiemes
    ) external onlyRole(SYNDIC_ROLE) {

        require(coproprietaire != address(0), "Invalid address");
        require(!whitelist[coproprietaire], "Already registered");
        require(nombreTantiemes > 0, "Invalid tantiemes");

        whitelist[coproprietaire] = true;
        tantiemes[coproprietaire] = nombreTantiemes;

        _grantRole(
            keccak256("COPROPRIETAIRE_ROLE"),
            coproprietaire
        );

        _mint(coproprietaire, nombreTantiemes);
    }

    // Changer le syndic
    function transfererSyndic(address nouveauSyndic)
        external onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(nouveauSyndic != address(0), "Invalid address");

        _grantRole(SYNDIC_ROLE, nouveauSyndic);
        _revokeRole(SYNDIC_ROLE, msg.sender);
    }

    // Contrôle des transferts ERC-20
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override {

        if (from != address(0) && from != address(this)) {
            require(whitelist[from], "Sender not whitelisted");
        }

        if (to != address(0) && to != address(this)) {
            require(whitelist[to], "Receiver not whitelisted");
        }

        super._update(from, to, value);
    }
}
