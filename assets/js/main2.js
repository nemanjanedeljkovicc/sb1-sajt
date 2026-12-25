/* =====================================
   GLOBALNE PROMENLJIVE
===================================== */

let sviProizvodi = [];
let odabraneKategorije = [];
let odabraniBrendovi = [];

let pretraga = "";
let sortiranjeTip = "";
let odabranaBoja = "";

/* =====================================
   AJAX FUNKCIJA
===================================== */

function dohvatiJson(url, callback) {
    $.ajax({
        url: url,
        method: "GET",
        dataType: "json",
        success: function (podaci) {
            callback(podaci);
        },
        error: function (xhr) {
            console.error("Greška pri učitavanju:", url, xhr);
        }
    });
}

/* =====================================
   POMOĆNE FUNKCIJE
===================================== */

function escapeHtml(vrednost) {
    return String(vrednost ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function cenaProizvoda(proizvod) {
    const cenaSaPopustom = Number(proizvod?.cena?.saPopustom);
    const cenaBezPopusta = Number(proizvod?.cena?.bezPopusta);

    if (Number.isFinite(cenaSaPopustom) && cenaSaPopustom > 0) {
        return cenaSaPopustom;
    }

    return Number.isFinite(cenaBezPopusta) ? cenaBezPopusta : 0;
}

function formatCena(cena) {
    return Number(cena).toLocaleString("sr-RS") + " RSD";
}

function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem("productsCart"));
        if (!Array.isArray(cart)) return [];

        return cart.filter(p =>
            Number.isInteger(Number(p.id)) &&
            Number.isInteger(Number(p.quantity)) &&
            Number(p.quantity) > 0
        );
    } catch (error) {
        return [];
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem("productsCart", JSON.stringify(cart));
        updateCartCounter();
    } catch (error) {
        prikaziPoruku("Nije moguće sačuvati korpu.");
    }
}

/* =====================================
   NAVIGACIJA
===================================== */

function ispisNavigacije(nizMeni) {
    const trenutnaStranica = window.location.pathname.split("/").pop() || "index.html";

    let ispis = `
        <nav class="navbar navbar-expand-lg">
            <div class="container">
                <a class="navbar-brand d-flex align-items-center" href="index.html">
                    <img src="assets/img/logo.png" alt="SB1 logo">
                    SB1
                </a>

                <button class="navbar-toggler" type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarNav">
                    <span class="navbar-toggler-icon"></span>
                </button>

                <div class="collapse navbar-collapse" id="navbarNav">
                    <ul class="navbar-nav ms-auto align-items-lg-center">
    `;

    for (const m of nizMeni) {
        const aktivna = m.href === trenutnaStranica ? "active" : "";
        ispis += `
            <li class="nav-item">
                <a class="nav-link ${aktivna}" href="${escapeHtml(m.href)}">
                    ${escapeHtml(m.tekst)}
                </a>
            </li>
        `;
    }

    ispis += `
                        <li class="nav-item">
                            <a class="nav-link cart-link" href="korpa.html">
                                <i class="fa-solid fa-basket-shopping"></i>
                                Korpa
                                <span id="broj-proizvoda" class="badge rounded-pill cart-badge">0</span>
                            </a>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    `;

    $("#navigacija").html(ispis);
    updateCartCounter();
}

/* =====================================
   BROJ PROIZVODA U KORPI
===================================== */

function updateCartCounter() {
    const cart = getCart();
    const broj = cart.reduce((ukupno, proizvod) => ukupno + Number(proizvod.quantity), 0);
    $("#broj-proizvoda").text(broj);
}

/* =====================================
   KARTICA PROIZVODA
===================================== */

function napraviKarticu(proizvod) {
    const cena = cenaProizvoda(proizvod);
    const staraCena = Number(proizvod?.cena?.bezPopusta);
    const popust = Number.isFinite(staraCena) && staraCena > cena;

    return `
        <div class="col-12 col-sm-6 col-lg-3">
            <div class="product-card">
                <div class="product-image">
                    ${popust ? `<span class="discount-badge">Akcija</span>` : ""}
                    <img src="${escapeHtml(proizvod.src)}" alt="${escapeHtml(proizvod.naziv)}" loading="lazy">
                </div>

                <div class="product-content">
                    <h3>${escapeHtml(proizvod.naziv)}</h3>
                    <p>${escapeHtml(proizvod.opis)}</p>

                    <div class="product-price">
                        ${popust ? `<span class="old-price">${formatCena(staraCena)}</span>` : ""}
                        ${formatCena(cena)}
                    </div>

                    <button type="button" class="add-to-cart" data-id="${Number(proizvod.id)}">
                        <i class="fa-solid fa-cart-plus"></i>
                        Dodaj u korpu
                    </button>
                </div>
            </div>
        </div>
    `;
}

/* =====================================
   ISPIS PROIZVODA
===================================== */

function ispisSvihProizvoda(niz, blok) {
    if (!blok.length) return;

    if (!niz.length) {
        blok.html(`
            <div class="col-12">
                <div class="empty-message">
                    <i class="fa-solid fa-box-open fa-3x mb-3"></i>
                    <h4>Nema pronađenih proizvoda.</h4>
                    <p>Pokušajte sa drugim kriterijumima pretrage.</p>
                </div>
            </div>
        `);
    } else {
        const ispis = niz.map(napraviKarticu).join("");
        blok.html(ispis);
    }

    $("#brojRezultata").text("Pronađeno proizvoda: " + niz.length);
}

/* =====================================
   TOP PONUDA I ODABRANI PROIZVODI
===================================== */

function ispisTopPonuda(niz, blok, promenljiva) {
    if (!blok.length) return;

    const filtrirani = niz.filter(proizvod => proizvod[promenljiva] === true);

    if (!filtrirani.length) {
        blok.html(`
            <div class="col-12 text-center">
                Trenutno nema proizvoda za prikaz.
            </div>
        `);
        return;
    }

    blok.html(filtrirani.map(napraviKarticu).join(""));
}

/* =====================================
   LOGOTIPI BRENDOVA
===================================== */

function ispisLogo(nizLogo) {
    if (!$("#ispis_logo").length) return;

    const ispis = nizLogo.map(n => `
        <div class="col-6 col-md-4 col-lg-2">
            <div class="brand-card">
                <img src="${escapeHtml(n.src)}" alt="${escapeHtml(n.alt)}" loading="lazy">
            </div>
        </div>
    `).join("");

    $("#ispis_logo").html(ispis);
}

/* =====================================
   FOOTER
===================================== */

function ispisFutera(podaci) {
    if (!$("#social").length) return;

    let ispis = `
        <div class="col-lg-4 col-md-6">
            <h4 class="text-center">Prati nas</h4>
            <ul class="d-flex justify-content-center gap-3">
    `;

    for (const n of (podaci.ikonice || [])) {
        ispis += `
            <li>
                <a href="${escapeHtml(n.href)}" target="_blank" rel="noopener noreferrer" class="social-icon">
                    <i class="${escapeHtml(n.ikonica)}"></i>
                </a>
            </li>
        `;
    }

    ispis += `</ul></div>`;

    for (const f of (podaci.ponuda || [])) {
        ispis += `
            <div class="col-lg-4 col-md-6">
                <h4 class="text-center">${escapeHtml(f.naslov)}</h4>
                <ul class="text-center">
                    <li>${escapeHtml(f.opis?.prvi)}</li>
                    <li>${escapeHtml(f.opis?.drugi)}</li>
                    <li>${escapeHtml(f.opis?.treci)}</li>
                </ul>
            </div>
        `;
    }

    $("#social").html(ispis);
}

/* =====================================
   UČITAVANJE JSON PODATAKA
===================================== */

function ucitajProizvode() {
    dohvatiJson("assets/sviProizvodi.json", function (data) {
        sviProizvodi = Array.isArray(data) ? data : [];

        ispisSvihProizvoda(sviProizvodi, $("#ispisProizvoda"));
        ispisTopPonuda(sviProizvodi, $("#topPonuda"), "topPonuda");
        ispisTopPonuda(sviProizvodi, $("#proizvodi"), "odabranPr");

        try {
            localStorage.setItem("sviProizvodi", JSON.stringify(sviProizvodi));
        } catch (e) {
            console.warn("Nije moguće sačuvati proizvode u localStorage:", e);
        }
    });
}

function ucitajMeni() {
    dohvatiJson("assets/meni.json", ispisNavigacije);
}

function ucitajBrendove() {
    dohvatiJson("assets/brendovi.json", function (data) {
        let ispis = `<h3>Brendovi</h3><div class="filter-options">`;
        for (const brend of data) {
            ispis += `
                <label class="filter-label">
                    <input type="checkbox" class="filter-brend" value="${escapeHtml(brend.id)}">
                    <span>${escapeHtml(brend.naziv)}</span>
                </label>
            `;
        }
        ispis += `</div>`;
        $("#listaBrendovi").html(ispis);
    });
}

function ucitajKategorije() {
    dohvatiJson("assets/kategorija.json", function (data) {
        let ispis = `<h3>Kategorije</h3><div class="filter-options">`;
        for (const kategorija of data) {
            ispis += `
                <label class="filter-label">
                    <input type="checkbox" class="filter-kategorija" value="${escapeHtml(kategorija.id)}">
                    <span>${escapeHtml(kategorija.naziv)}</span>
                </label>
            `;
        }
        ispis += `</div>`;
        $("#listaKategorije").html(ispis);
    });
}

function ucitajLogotipe() {
    dohvatiJson("assets/logo.json", ispisLogo);
}

function ucitajFooter() {
    dohvatiJson("assets/footer.json", ispisFutera);
}

/* =====================================
   FILTRIRANJE I SORTIRANJE
===================================== */

function filtrirajProizvode() {
    let filtrirani = [...sviProizvodi];

    if (odabraneKategorije.length > 0) {
        filtrirani = filtrirani.filter(p => odabraneKategorije.includes(String(p.kategorija)));
    }

    if (odabraniBrendovi.length > 0) {
        filtrirani = filtrirani.filter(p => odabraniBrendovi.includes(String(p.brend)));
    }

    if (pretraga !== "") {
        filtrirani = filtrirani.filter(p => String(p.naziv || "").toLowerCase().includes(pretraga));
    }

    if (odabranaBoja !== "") {
        filtrirani = filtrirani.filter(p => String(p.boja || "").toLowerCase() === odabranaBoja.toLowerCase());
    }

    if (sortiranjeTip === "nazivAsc") {
        filtrirani.sort((a, b) => String(a.naziv).localeCompare(String(b.naziv), "sr"));
    } else if (sortiranjeTip === "nazivDesc") {
        filtrirani.sort((a, b) => String(b.naziv).localeCompare(String(a.naziv), "sr"));
    } else if (sortiranjeTip === "cenaAsc") {
        filtrirani.sort((a, b) => cenaProizvoda(a) - cenaProizvoda(b));
    } else if (sortiranjeTip === "cenaDesc") {
        filtrirani.sort((a, b) => cenaProizvoda(b) - cenaProizvoda(a));
    }

    ispisSvihProizvoda(filtrirani, $("#ispisProizvoda"));
}

$(document).on("change", ".filter-kategorija", function () {
    odabraneKategorije = $(".filter-kategorija:checked").map((_, el) => String($(el).val())).get();
    filtrirajProizvode();
});

$(document).on("change", ".filter-brend", function () {
    odabraniBrendovi = $(".filter-brend:checked").map((_, el) => String($(el).val())).get();
    filtrirajProizvode();
});

$(document).on("input", "#pretragaNaziv", function () {
    pretraga = $(this).val().trim().toLowerCase();
    filtrirajProizvode();
});

$(document).on("change", "#sortiranjeNaziv", function () {
    sortiranjeTip = $(this).val();
    filtrirajProizvode();
});

$(document).on("change", "#sortiranjeBoje", function () {
    const val = $(this).val();
    odabranaBoja = val === "0" ? "" : val;
    filtrirajProizvode();
});

$(document).on("click", "#resetFiltera", function () {
    odabraneKategorije = [];
    odabraniBrendovi = [];
    pretraga = "";
    sortiranjeTip = "";
    odabranaBoja = "";

    $(".filter-kategorija, .filter-brend").prop("checked", false);
    $("#pretragaNaziv").val("");
    $("#sortiranjeNaziv, #sortiranjeBoje").val("0");

    filtrirajProizvode();
});

/* =====================================
   KORPA
===================================== */

function addToCart() {
    const id = Number($(this).data("id"));
    if (!Number.isInteger(id) || id <= 0) return;

    const cart = getCart();
    const postojeci = cart.find(p => Number(p.id) === id);

    if (postojeci) {
        postojeci.quantity++;
    } else {
        cart.push({ id, quantity: 1 });
    }

    saveCart(cart);
    prikaziPoruku("Proizvod je dodat u korpu!");
}

$(document).on("click", ".add-to-cart", addToCart);

function prikaziPoruku(poruka) {
    const porukaHtml = `
        <div class="cart-notification">
            <i class="fa-solid fa-circle-check"></i>
            ${escapeHtml(poruka)}
        </div>
    `;

    $(".cart-notification").remove();
    $("body").append(porukaHtml);

    setTimeout(() => {
        $(".cart-notification").fadeOut(300, function () {
            $(this).remove();
        });
    }, 2000);
}

function displayCartData() {
    const cart = getCart();
    if (cart.length === 0) {
        showEmptyCart();
        return;
    }

    dohvatiJson("assets/sviProizvodi.json", function (data) {
        const proizvodiZaPrikaz = [];

        for (const proizvod of data) {
            const uKorpi = cart.find(p => Number(p.id) === Number(proizvod.id));
            if (uKorpi) {
                proizvodiZaPrikaz.push({ ...proizvod, quantity: uKorpi.quantity });
            }
        }

        if (proizvodiZaPrikaz.length === 0) {
            showEmptyCart();
            return;
        }

        generateTable(proizvodiZaPrikaz);
    });
}

function showEmptyCart() {
    $("#content").html(`
        <div class="empty-cart text-center py-5">
            <i class="fa-solid fa-basket-shopping fa-3x mb-3"></i>
            <h2>Vaša korpa je prazna</h2>
            <p>Još uvek niste dodali nijedan proizvod.</p>
            <a href="prodavnica.html" class="btn btn-primary">Poseti prodavnicu</a>
        </div>
    `);
}

function generateTable(proizvodi) {
    let ukupno = 0;

    let html = `
        <div class="cart-table-wrapper">
            <table class="cart-table">
                <thead>
                    <tr>
                        <th>Proizvod</th>
                        <th>Naziv</th>
                        <th>Cena</th>
                        <th>Količina</th>
                        <th>Ukupno</th>
                        <th>Ukloni</th>
                    </tr>
                </thead>
                <tbody>
    `;

    for (const p of proizvodi) {
        const cena = cenaProizvoda(p);
        const ukupnaCena = cena * p.quantity;
        ukupno += ukupnaCena;

        html += `
            <tr>
                <td><img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.naziv)}" class="cart-product-image"></td>
                <td><strong>${escapeHtml(p.naziv)}</strong></td>
                <td>${formatCena(cena)}</td>
                <td>
                    <div class="quantity-control">
                        <button type="button" class="quantity-btn" data-id="${Number(p.id)}" data-delta="-1">-</button>
                        <span>${Number(p.quantity)}</span>
                        <button type="button" class="quantity-btn" data-id="${Number(p.id)}" data-delta="1">+</button>
                    </div>
                </td>
                <td><strong>${formatCena(ukupnaCena)}</strong></td>
                <td>
                    <button type="button" class="remove-product" data-id="${Number(p.id)}">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }

    html += `
                </tbody>
            </table>
        </div>

        <div class="cart-summary mt-4">
            <h3>Ukupno za uplatu:</h3>
            <h2>${formatCena(ukupno)}</h2>
            <a href="prodavnica.html" class="btn btn-outline-primary">Nastavi kupovinu</a>
        </div>
    `;

    $("#content").html(html);
}

function changeQuantity(id, promena) {
    let cart = getCart();
    const proizvod = cart.find(p => Number(p.id) === Number(id));
    if (!proizvod) return;

    proizvod.quantity += promena;
    if (proizvod.quantity <= 0) {
        cart = cart.filter(p => Number(p.id) !== Number(id));
    }

    saveCart(cart);
    displayCartData();
}

function removeFromCart(id) {
    const cart = getCart().filter(p => Number(p.id) !== Number(id));
    saveCart(cart);
    displayCartData();
}

$(document).on("click", ".quantity-btn", function () {
    const id = Number($(this).data("id"));
    const delta = Number($(this).data("delta"));
    changeQuantity(id, delta);
});

$(document).on("click", ".remove-product", function () {
    const id = Number($(this).data("id"));
    removeFromCart(id);
});

$(document).on("click", "#isprazniKorpu", function () {
    if (confirm("Da li ste sigurni da želite da ispraznite korpu?")) {
        localStorage.removeItem("productsCart");
        updateCartCounter();
        displayCartData();
    }
});

/* =====================================
   FORMA, GRADOVI I DRŽAVE
===================================== */

function listaGradovi() {
    const gradovi = ["Beograd", "Valjevo", "Niš", "Šabac", "Novi Sad", "Kraljevo"];
    let ispis = `<select id="ddlGradovi" class="form-select"><option value="0">Izaberite grad</option>`;
    for (const grad of gradovi) {
        ispis += `<option value="${escapeHtml(grad)}">${escapeHtml(grad)}</option>`;
    }
    ispis += `</select><span class="span5">Morate izabrati grad.</span>`;
    $("#grad").html(ispis);
}

function listaDrzava() {
    const drzave = ["Srbija", "Hrvatska", "Crna Gora", "Mađarska", "Bugarska", "Makedonija"];
    let ispis = `<select id="ddlDrzava" class="form-select"><option value="0">Izaberite državu</option>`;
    for (const drzava of drzave) {
        ispis += `<option value="${escapeHtml(drzava)}">${escapeHtml(drzava)}</option>`;
    }
    ispis += `</select><span class="span6">Morate izabrati državu.</span>`;
    $("#drzava").html(ispis);
}

const imeRegex = /^[A-ZŠĐČĆŽ][a-zšđčćž]{1,19}$/;
const prezimeRegex = /^[A-ZŠĐČĆŽ][a-zšđčćž]{1,24}$/;
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const telefonRegex = /^\d{9,10}$/;
const porukaRegex = /^.{10,}$/;

function prikaziGresku(input, greska, uslov) {
    $(input).toggleClass("is-invalid", !uslov);
    $(greska).toggleClass("prikazi", !uslov);
}

function validacijaForme() {
    const ime = $("#textIme").val()?.trim() || "";
    const prezime = $("#textPrezime").val()?.trim() || "";
    const email = $("#textEmail").val()?.trim() || "";
    const telefon = $("#textTelefon").val()?.trim() || "";
    const poruka = $("#textArea").val()?.trim() || "";
    const grad = $("#ddlGradovi").val();
    const drzava = $("#ddlDrzava").val();

    const imeValidno = imeRegex.test(ime);
    const prezimeValidno = prezimeRegex.test(prezime);
    const emailValidan = emailRegex.test(email);
    const telefonValidan = telefonRegex.test(telefon);
    const porukaValidna = porukaRegex.test(poruka);
    const gradValidan = grad !== "0" && grad !== null;
    const drzavaValidna = drzava !== "0" && drzava !== null;

    prikaziGresku("#textIme", ".span1", imeValidno);
    prikaziGresku("#textPrezime", ".span2", prezimeValidno);
    prikaziGresku("#textEmail", ".span3", emailValidan);
    prikaziGresku("#textTelefon", ".span4", telefonValidan);
    prikaziGresku("#ddlGradovi", ".span5", gradValidan);
    prikaziGresku("#ddlDrzava", ".span6", drzavaValidna);
    prikaziGresku("#textArea", ".span7", porukaValidna);

    return imeValidno && prezimeValidno && emailValidan && telefonValidan && porukaValidna && gradValidan && drzavaValidna;
}

function sacuvajPodatkeForme() {
    const podaci = {
        ime: $("#textIme").val()?.trim() || "",
        prezime: $("#textPrezime").val()?.trim() || "",
        email: $("#textEmail").val()?.trim() || "",
        telefon: $("#textTelefon").val()?.trim() || "",
        area: $("#textArea").val()?.trim() || "",
        grad: $("#ddlGradovi").val(),
        drzava: $("#ddlDrzava").val()
    };

    localStorage.setItem("podaci", JSON.stringify(podaci));
}

function ucitajPodatkeForme() {
    const sacuvaniPodaci = localStorage.getItem("podaci");
    if (!sacuvaniPodaci) return;

    try {
        const podaci = JSON.parse(sacuvaniPodaci);
        $("#textIme").val(podaci.ime || "");
        $("#textPrezime").val(podaci.prezime || "");
        $("#textEmail").val(podaci.email || "");
        $("#textTelefon").val(podaci.telefon || "");
        $("#textArea").val(podaci.area || "");

        if (podaci.grad && $(`#ddlGradovi option[value="${podaci.grad}"]`).length) {
            $("#ddlGradovi").val(podaci.grad);
        }
        if (podaci.drzava && $(`#ddlDrzava option[value="${podaci.drzava}"]`).length) {
            $("#ddlDrzava").val(podaci.drzava);
        }
    } catch (e) {
        console.warn("Neispravan JSON u localStorage podaci:", e);
    }
}

$(document).on("input", "#textIme", function () {
    prikaziGresku("#textIme", ".span1", imeRegex.test($(this).val().trim()));
});
$(document).on("input", "#textPrezime", function () {
    prikaziGresku("#textPrezime", ".span2", prezimeRegex.test($(this).val().trim()));
});
$(document).on("input", "#textEmail", function () {
    prikaziGresku("#textEmail", ".span3", emailRegex.test($(this).val().trim()));
});
$(document).on("input", "#textTelefon", function () {
    prikaziGresku("#textTelefon", ".span4", telefonRegex.test($(this).val().trim()));
});
$(document).on("input", "#textArea", function () {
    prikaziGresku("#textArea", ".span7", porukaRegex.test($(this).val().trim()));
});
$(document).on("change", "#ddlGradovi", function () {
    prikaziGresku("#ddlGradovi", ".span5", $(this).val() !== "0");
});
$(document).on("change", "#ddlDrzava", function () {
    prikaziGresku("#ddlDrzava", ".span6", $(this).val() !== "0");
});

$(document).on("click", "#dugme1", function (e) {
    e.preventDefault();

    if (validacijaForme()) {
        sacuvajPodatkeForme();
        $(".span8")
            .text("Podaci su uspešno sačuvani!")
            .removeClass("prikazi")
            .addClass("prikazi2");
    } else {
        $(".span8")
            .text("Molimo vas da ispravno popunite sva polja.")
            .removeClass("prikazi2")
            .addClass("prikazi");
    }
});

$(document).on("click", "#dugme2", function (e) {
    e.preventDefault();
    localStorage.removeItem("podaci");

    $("#textIme, #textPrezime, #textEmail, #textTelefon, #textArea").val("");
    $("#ddlGradovi, #ddlDrzava").val("0");
    $(".prikazi, .prikazi2").removeClass("prikazi prikazi2");
    $(".is-invalid").removeClass("is-invalid");
});

/* =====================================
   POKRETANJE
===================================== */

$(document).ready(function () {
    if ($("#navigacija").length) ucitajMeni();
    if ($("#ispisProizvoda, #topPonuda, #proizvodi").length) ucitajProizvode();
    if ($("#listaKategorije").length) ucitajKategorije();
    if ($("#listaBrendovi").length) ucitajBrendove();
    if ($("#ispis_logo").length) ucitajLogotipe();
    if ($("#social").length) ucitajFooter();

    if ($("#grad").length) listaGradovi();
    if ($("#drzava").length) listaDrzava();
    if ($("#textIme").length) ucitajPodatkeForme();

    updateCartCounter();

    if ($("#content").length) {
        displayCartData();
    }
});
