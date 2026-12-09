
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CoproprieteToken is ERC20, AccessControl, Ownable {

    // =========================
    // ROLES
    // =========================

    bytes32 public constant SYNDIC_ROLE =
        keccak256("SYNDIC_ROLE");

    bytes32 public constant COPROPRIETAIRE_ROLE =
        keccak256("COPROPRIETAIRE_ROLE");

    // =========================
    // VARIABLES
    // =========================

    mapping(address => bool) public whitelist;
    mapping(address => uint256) public tantiemes;
    mapping(address => string) public nomsCoproprietaires;

    address public voteContract;

    uint256 public nombreCoproprietaires;

    bool private transfertProprieteEnCours; // autorisation exceptionnelle de transfert de jetons

    // =========================
    // EVENEMENTS
    // =========================

    event CoproprietaireAjoute(
        address indexed coproprietaire,
        uint256 nombreTantiemes
    );

    event VoteContractConfigure(
        address indexed voteContract
    );

    event SyndicTransfere(
        address indexed ancienSyndic,
        address indexed nouveauSyndic
    );

    event CoproprietaireTransfere(
    address indexed ancienCoproprietaire,
    address indexed nouveauCoproprietaire,
    uint256 nombreTantiemes
    );

    event CoproprietaireSupprime(
        address indexed coproprietaire
    );

    // =========================
    // CONSTRUCTEUR
    // =========================

    constructor()
        ERC20("Copropriete Token", "CPT")
        Ownable(msg.sender)
    {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SYNDIC_ROLE, msg.sender);
    }

    // Un jeton = un tantieme entier
    function decimals()
        public
        pure
        override
        returns (uint8)
    {
        return 0;
    }

    // =========================
    // CONFIGURATION
    // =========================

    function setVoteContract(address _voteContract)
        external
        onlyRole(SYNDIC_ROLE)
    {
        require(
            _voteContract != address(0),
            "Invalid address"
        );

        require(
            _voteContract.code.length > 0,
            "Not a contract"
        );

        require(
            voteContract == address(0),
            "Already configured"
        );

        require(
            !whitelist[_voteContract],
            "Already a coproprietaire"
        );

        voteContract = _voteContract;

        emit VoteContractConfigure(_voteContract);
    }

    // =========================
    // GESTION DES COPROPRIETAIRES
    // =========================

    function ajouterCoproprietaire(
        address coproprietaire,
        string calldata nom,
        uint256 nombreTantiemes
    )
        external
        onlyRole(SYNDIC_ROLE)
    {
        require(
            coproprietaire != address(0),
            "Invalid address"
        );

        require(
            coproprietaire != voteContract,
            "Invalid coproprietaire"
        );

        require(
            !whitelist[coproprietaire],
            "Already registered"
        );

        //require(
            //nombreTantiemes > 0,
            //"Invalid tantiemes"
        //);

        require(
            bytes(nom).length > 0,
            "Empty name"
        );

        whitelist[coproprietaire] = true;
        nomsCoproprietaires[coproprietaire] = nom;
        tantiemes[coproprietaire] = nombreTantiemes;

        nombreCoproprietaires++;

        _grantRole(
            COPROPRIETAIRE_ROLE,
            coproprietaire
        );

        _mint(coproprietaire, nombreTantiemes);

        emit CoproprietaireAjoute(
            coproprietaire,
            nombreTantiemes
        );
    }


    function transfererCoproprietaire(
    address ancienCoproprietaire,
    address nouveauCoproprietaire,
    string calldata nouveauNom
    )
        external
        onlyRole(SYNDIC_ROLE)
    {
        require(
            whitelist[ancienCoproprietaire],
            "Old coproprietaire not registered"
        );

        require(
            nouveauCoproprietaire != address(0),
            "Invalid address"
        );

        require(
            nouveauCoproprietaire != ancienCoproprietaire,
            "Same address"
        );

        require(
            nouveauCoproprietaire != voteContract,
            "Invalid new owner"
        );

        require(
            bytes(nouveauNom).length > 0,
            "Empty name"
        );

        uint256 montant = tantiemes[ancienCoproprietaire];

        require(
            montant > 0,
            "No tantiemes"
        );

        // Tous les jetons doivent être dans le portefeuille
        require(
            balanceOf(ancienCoproprietaire) == montant,
            "Tokens locked in voting"
        );

        // Enregistrement du nouveau copropriétaire
        if (!whitelist[nouveauCoproprietaire]) {
            whitelist[nouveauCoproprietaire] = true;
            nomsCoproprietaires[nouveauCoproprietaire] = nouveauNom;
            _grantRole(COPROPRIETAIRE_ROLE, nouveauCoproprietaire);
            nombreCoproprietaires++;
        }

        tantiemes[nouveauCoproprietaire] += montant;

        nomsCoproprietaires[nouveauCoproprietaire] = nouveauNom;

        nombreCoproprietaires--;

        // Transfert des jetons
        transfertProprieteEnCours = true;

        _transfer(
            ancienCoproprietaire,
            nouveauCoproprietaire,
            montant
        );

        transfertProprieteEnCours = false;

        // Suppression de l'ancien copropriétaire
        whitelist[ancienCoproprietaire] = false;

        tantiemes[ancienCoproprietaire] = 0;

        delete nomsCoproprietaires[ancienCoproprietaire];

        _revokeRole(
            COPROPRIETAIRE_ROLE,
            ancienCoproprietaire
        );

        emit CoproprietaireTransfere(
            ancienCoproprietaire,
            nouveauCoproprietaire,
            montant
        );
    }


    function supprimerCoproprietaire(address coproprietaire)
        external
        onlyRole(SYNDIC_ROLE)
    {
        require(
            whitelist[coproprietaire],
            "Coproprietaire not registered"
        );

        require(
            tantiemes[coproprietaire] == 0,
            "Coproprietaire still owns tantiemes"
        );

        require(
            balanceOf(coproprietaire) == 0,
            "Coproprietaire still owns tokens"
        );

        whitelist[coproprietaire] = false;

        delete nomsCoproprietaires[coproprietaire];

        _revokeRole(
            COPROPRIETAIRE_ROLE,
            coproprietaire
        );

        nombreCoproprietaires--;

        emit CoproprietaireSupprime(coproprietaire);
    }


    // =========================
    // TRANSFERT DU SYNDIC
    // =========================

    function transfererSyndic(address nouveauSyndic)
        external
        onlyOwner
    {
        transferOwnership(nouveauSyndic);
    }

    function transferOwnership(address nouveauSyndic)
        public
        override
        onlyOwner
    {
        address ancienSyndic = owner();

        require(
            nouveauSyndic != address(0),
            "Invalid address"
        );

        require(
            nouveauSyndic != ancienSyndic,
            "Same syndic"
        );

        _grantRole(DEFAULT_ADMIN_ROLE, nouveauSyndic);
        _grantRole(SYNDIC_ROLE, nouveauSyndic);

        _revokeRole(SYNDIC_ROLE, ancienSyndic);
        _revokeRole(DEFAULT_ADMIN_ROLE, ancienSyndic);

        super.transferOwnership(nouveauSyndic);

        emit SyndicTransfere(
            ancienSyndic,
            nouveauSyndic
        );
    }

    function renounceOwnership()
    public
    view
    override
    onlyOwner
    {
        revert("Ownership required");
    }

    // =========================
    // SECURITE DES TRANSFERTS
    // =========================

    function _update(
        address from,
        address to,
        uint256 value
    )
        internal
        override
    {
        // Emission initiale des jetons
        if (from == address(0)) {

            require(
                whitelist[to],
                "Receiver not whitelisted"
            );

        // Depot des jetons lors du vote
        } else if (
            voteContract != address(0)
            && to == voteContract
        ) {

            require(
                whitelist[from],
                "Sender not whitelisted"
            );

            require(
                msg.sender == voteContract,
                "Only vote contract"
            );

        // Restitution des jetons
        } else if (
            voteContract != address(0)
            && from == voteContract
        ) {

            require(
                whitelist[to],
                "Receiver not whitelisted"
            );

            require(
                value <= tantiemes[to] - balanceOf(to),
                "Exceeds assigned tantiemes"
            );

        // Transfert de propriété entre coproprietaires
        } else if (transfertProprieteEnCours) {

            require(
                whitelist[from] && whitelist[to],
                "Invalid property transfer"
            );

        // Interdiction des autres transferts
        } else {

            revert("Transfer not allowed");

        }

        super._update(from, to, value);
    }
}
