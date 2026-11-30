
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface ICoproprieteToken is IERC20 {

    function whitelist(address account)
        external view returns (bool);

    function tantiemes(address account)
        external view returns (uint256);

    function hasRole(bytes32 role, address account)
        external view returns (bool);

    function voteContract()
        external view returns (address);
}

contract AssembleeGenerale is
    AccessControl,
    Ownable,
    ReentrancyGuard
{
    using SafeERC20 for IERC20;

    // =========================
    // ROLES
    // =========================

    bytes32 public constant SYNDIC_ROLE =
        keccak256("SYNDIC_ROLE");

    bytes32 public constant COPROPRIETAIRE_ROLE =
        keccak256("COPROPRIETAIRE_ROLE");

    // =========================
    // ENUMERATIONS
    // =========================

    enum Choix {
        Pour,
        Contre,
        Abstention
    }

    enum Etat {
        EnCours,
        Approuvee,
        Rejetee
    }

    // =========================
    // STRUCTURES
    // =========================

    struct Resolution {
        string sujet;
        uint256 pour;
        uint256 contre;
        uint256 abstention;
        bool cloturee;
        bool approuvee;
    }

    // =========================
    // VARIABLES
    // =========================

    IERC20 public immutable token;

    ICoproprieteToken public immutable coproToken;

    string public numeroImmatriculation;
    string public adresseBien;
    string public referenceAG;

    uint256 public nombreResolutions;

    uint256 public resolutionActive;

    uint256 public constant TAILLE_MAX_LOT = 20;

    mapping(uint256 => Resolution) public resolutions;

    mapping(uint256 => mapping(address => bool))
        public aVote;

    mapping(uint256 => mapping(address => uint256))
        public depots;

    mapping(uint256 => address[])
        private votants;

    mapping(uint256 => uint256)
        public indexRemboursement;

    // =========================
    // EVENEMENTS
    // =========================

    event ResolutionCreee(
        uint256 indexed id,
        string sujet
    );

    event VoteEnregistre(
        uint256 indexed id,
        address indexed coproprietaire,
        Choix choix,
        uint256 tantiemes
    );

    event ResolutionCloturee(
        uint256 indexed id,
        bool approuvee,
        uint256 pour,
        uint256 contre,
        uint256 abstention
    );

    event JetonsRestitues(
        uint256 indexed id,
        address indexed coproprietaire,
        uint256 montant
    );

    event SyndicTransfere(
        address indexed ancienSyndic,
        address indexed nouveauSyndic
    );

    // =========================
    // CONSTRUCTEUR
    // =========================

    constructor(
        address adresseToken,
        string memory _numeroImmatriculation,
        string memory _adresseBien,
        string memory _referenceAG
    )
        Ownable(msg.sender)
    {
        require(
            adresseToken != address(0),
            "Invalid token"
        );

        require(
            adresseToken.code.length > 0,
            "Not a contract"
        );

        require(
            bytes(_numeroImmatriculation).length > 0,
            "Empty registration"
        );

        require(
            bytes(_adresseBien).length > 0,
            "Empty address"
        );

        require(
            bytes(_referenceAG).length > 0,
            "Empty AG reference"
        );

        token = IERC20(adresseToken);

        coproToken = ICoproprieteToken(adresseToken);

        numeroImmatriculation = _numeroImmatriculation;

        adresseBien = _adresseBien;

        referenceAG = _referenceAG;

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SYNDIC_ROLE, msg.sender);
    }

    // =========================
    // CREATION DES RESOLUTIONS
    // =========================

    function creerResolution(string calldata sujet)
        external
        onlyRole(SYNDIC_ROLE)
    {
        require(
            bytes(sujet).length > 0,
            "Empty subject"
        );

        require(
            coproToken.voteContract() == address(this),
            "Vote contract not configured"
        );

        if (resolutionActive != 0) {

            require(
                resolutions[resolutionActive].cloturee,
                "Previous resolution still open"
            );

            require(
                indexRemboursement[resolutionActive]
                    == votants[resolutionActive].length,
                "Refunds pending"
            );
        }

        nombreResolutions++;

        resolutionActive = nombreResolutions;

        resolutions[nombreResolutions].sujet = sujet;

        emit ResolutionCreee(
            nombreResolutions,
            sujet
        );
    }

    // =========================
    // VOTE
    // =========================

    function voter(uint256 id, Choix choix)
        external
        nonReentrant
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        Resolution storage resolution = resolutions[id];

        require(
            !resolution.cloturee,
            "Vote closed"
        );

        require(
            !aVote[id][msg.sender],
            "Already voted"
        );

        require(
            coproToken.hasRole(
                COPROPRIETAIRE_ROLE,
                msg.sender
            ),
            "Not a coproprietaire"
        );

        require(
            coproToken.whitelist(msg.sender),
            "Not whitelisted"
        );

        uint256 montant = coproToken.tantiemes(
            msg.sender
        );

        require(
            montant > 0,
            "No tantiemes"
        );

        require(
            token.balanceOf(msg.sender) == montant,
            "Invalid token balance"
        );

        require(
            token.allowance(msg.sender, address(this))
                >= montant,
            "Insufficient allowance"
        );

        // Enregistrement avant interaction externe

        aVote[id][msg.sender] = true;

        depots[id][msg.sender] = montant;

        votants[id].push(msg.sender);

        if (choix == Choix.Pour) {

            resolution.pour += montant;

        } else if (choix == Choix.Contre) {

            resolution.contre += montant;

        } else {

            resolution.abstention += montant;
        }

        // Verrouillage des jetons

        token.safeTransferFrom(
            msg.sender,
            address(this),
            montant
        );

        emit VoteEnregistre(
            id,
            msg.sender,
            choix,
            montant
        );
    }

    // =========================
    // CLOTURE DE LA RESOLUTION
    // =========================

    function cloturerResolution(uint256 id)
        external
        onlyRole(SYNDIC_ROLE)
        nonReentrant
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        Resolution storage resolution = resolutions[id];

        require(
            !resolution.cloturee,
            "Already closed"
        );

        resolution.cloturee = true;

        // Majorite simple hors abstentions

        resolution.approuvee =
            resolution.pour > resolution.contre;

        emit ResolutionCloturee(
            id,
            resolution.approuvee,
            resolution.pour,
            resolution.contre,
            resolution.abstention
        );

        // Remboursement automatique du premier lot

        _rembourserLot(id, TAILLE_MAX_LOT);
    }

    // =========================
    // RESTITUTION INDIVIDUELLE
    // =========================

    function recupererJetons(uint256 id)
        external
        nonReentrant
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        require(
            resolutions[id].cloturee,
            "Not closed"
        );

        require(
            depots[id][msg.sender] > 0,
            "Nothing to refund"
        );

        _restituerJetons(id, msg.sender);
    }

    // =========================
    // RESTITUTION PAR LOTS
    // =========================

    function rembourserLot(
        uint256 id,
        uint256 tailleLot
    )
        external
        nonReentrant
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        require(
            resolutions[id].cloturee,
            "Not closed"
        );

        require(
            tailleLot > 0
                && tailleLot <= TAILLE_MAX_LOT,
            "Invalid batch size"
        );

        _rembourserLot(id, tailleLot);
    }

    function _rembourserLot(
        uint256 id,
        uint256 tailleLot
    )
        internal
    {
        uint256 debut = indexRemboursement[id];

        uint256 total = votants[id].length;

        uint256 fin = debut + tailleLot;

        if (fin > total) {
            fin = total;
        }

        for (uint256 i = debut; i < fin;) {

            address coproprietaire = votants[id][i];

            if (depots[id][coproprietaire] > 0) {

                _restituerJetons(
                    id,
                    coproprietaire
                );
            }

            unchecked {
                ++i;
            }
        }

        indexRemboursement[id] = fin;
    }

    function _restituerJetons(
        uint256 id,
        address coproprietaire
    )
        internal
    {
        uint256 montant =
            depots[id][coproprietaire];

        // Effets avant interaction externe

        depots[id][coproprietaire] = 0;

        token.safeTransfer(
            coproprietaire,
            montant
        );

        emit JetonsRestitues(
            id,
            coproprietaire,
            montant
        );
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
        override
        onlyOwner
    {
        revert("Ownership required");
    }

    // =========================
    // CONSULTATION
    // =========================

    function consulterResultat(uint256 id)
        external
        view
        returns (
            string memory sujet,
            uint256 pour,
            uint256 contre,
            uint256 abstention,
            bool cloturee,
            bool approuvee
        )
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        Resolution storage r = resolutions[id];

        return (
            r.sujet,
            r.pour,
            r.contre,
            r.abstention,
            r.cloturee,
            r.approuvee
        );
    }

    function consulterEtat(uint256 id)
        external
        view
        returns (Etat)
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        Resolution storage r = resolutions[id];

        if (!r.cloturee) {
            return Etat.EnCours;
        }

        if (r.approuvee) {
            return Etat.Approuvee;
        }

        return Etat.Rejetee;
    }

    function nombreVotants(uint256 id)
        external
        view
        returns (uint256)
    {
        return votants[id].length;
    }

    function totalTantiemesExprimes(uint256 id)
        external
        view
        returns (uint256)
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        Resolution storage r = resolutions[id];

        return r.pour + r.contre + r.abstention;
    }

    function remboursementTermine(uint256 id)
        external
        view
        returns (bool)
    {
        require(
            id > 0 && id <= nombreResolutions,
            "Invalid ID"
        );

        return resolutions[id].cloturee
            && indexRemboursement[id]
                == votants[id].length;
    }
}
