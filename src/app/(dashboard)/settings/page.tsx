"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Loader2, Save, Building2, Shield, Landmark, User, Palette, Pencil, Check,
  Sun, Moon, Monitor, PanelLeft, GripVertical, Eye, EyeOff, RotateCcw,
  LayoutDashboard, Package, ShoppingCart, FileText, TrendingDown, BarChart3,
  Tag, Users, CreditCard, Settings as SettingsIcon,
} from "lucide-react";
import { BankAccount } from "@/types";
import { formatCurrency, CURRENCY_OPTIONS } from "@/lib/currency";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEMO_EMAIL } from "@/lib/demo";
import { AlertTriangle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useSidebarConfig } from "@/hooks/useSidebarConfig";
import { Reorder } from "framer-motion";

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch: theme is undefined on SSR
  useEffect(() => setMounted(true), []);

  const options = [
    { value: "light", label: "Clair", icon: Sun, desc: "Fond blanc, interface lumineuse" },
    { value: "dark", label: "Sombre", icon: Moon, desc: "Fond sombre, moins de fatigue" },
    { value: "system", label: "Système", icon: Monitor, desc: "Suit votre appareil" },
  ] as const;

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Sun className="w-4 h-4" />
          Apparence
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Choisissez le thème de l&apos;interface. Par défaut, il suit les préférences de votre système.
        </p>
        {!mounted ? (
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-[120px] rounded-xl bg-muted/50 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {options.map(({ value, label, icon: Icon, desc }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  onClick={() => setTheme(value)}
                  className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 transition-all text-center ${
                    active
                      ? "border-emerald-500 bg-emerald-500/5"
                      : "border-border hover:border-emerald-500/40 hover:bg-muted/50"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "bg-emerald-500/10" : "bg-muted"}`}>
                    <Icon className={`w-5 h-5 ${active ? "text-emerald-500" : "text-muted-foreground"}`} />
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${active ? "text-emerald-500" : "text-foreground"}`}>{label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{desc}</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${active ? "bg-emerald-500" : "bg-muted border border-border"}`}>
                    {active && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const SECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "Dashboard": LayoutDashboard,
  "Produits & Services": Package,
  "Ventes": ShoppingCart,
  "Facturation": FileText,
  "Finances": TrendingDown,
  "Rapports": BarChart3,
  "Contacts": Tag,
  "Équipe": Users,
  "Abonnement": CreditCard,
  "Paramètres": SettingsIcon,
};

function SidebarCustomizationSection() {
  const { config, toggleSection, reorder, reset, isPinned, isHidden, DEFAULT_ORDER } = useSidebarConfig();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const hasChanges =
    config.hiddenSections.length > 0 ||
    JSON.stringify(config.order) !== JSON.stringify(DEFAULT_ORDER);

  if (!mounted) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PanelLeft className="w-4 h-4" />
            Barre latérale
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <PanelLeft className="w-4 h-4" />
          Barre latérale
        </CardTitle>
        {hasChanges && (
          <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground hover:text-foreground">
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Réinitialiser
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Masquez des sections ou réorganisez-les en les glissant.
          Le Dashboard et les Paramètres restent toujours visibles.
        </p>
        <Reorder.Group
          axis="y"
          values={config.order}
          onReorder={reorder}
          className="space-y-1.5"
        >
          {config.order.map((name) => {
            const Icon = SECTION_ICONS[name];
            const pinned = isPinned(name);
            const hidden = isHidden(name);

            return (
              <Reorder.Item
                key={name}
                value={name}
                dragListener={!pinned}
                className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                  hidden
                    ? "border-border/50 bg-muted/30 opacity-60"
                    : "border-border bg-card"
                } ${pinned ? "cursor-default" : "cursor-grab active:cursor-grabbing"}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical
                    className={`w-4 h-4 flex-shrink-0 ${
                      pinned ? "text-transparent" : "text-muted-foreground"
                    }`}
                  />
                  {Icon && (
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${
                        hidden ? "text-muted-foreground/50" : "text-emerald-500"
                      }`}
                    />
                  )}
                  <span
                    className={`text-sm font-medium truncate ${
                      hidden ? "text-muted-foreground line-through" : "text-foreground"
                    }`}
                  >
                    {name}
                  </span>
                  {pinned && (
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-md flex-shrink-0">
                      fixe
                    </span>
                  )}
                </div>
                <Switch
                  checked={!hidden}
                  onCheckedChange={() => toggleSection(name)}
                  disabled={pinned}
                  className="data-[state=checked]:bg-emerald-500 flex-shrink-0"
                />
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [savingCompany, setSavingCompany] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);

  // Company form
  const [companyName, setCompanyName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [taxId, setTaxId] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [companyCurrency, setCompanyCurrency] = useState("XAF");
  const [companyError, setCompanyError] = useState("");
  const [savedCompany, setSavedCompany] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Profile form
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [userCreatedAt, setUserCreatedAt] = useState("");

  // Personnalisation
  const [primaryColor, setPrimaryColor] = useState("#10b981");
  const [invoiceHeader, setInvoiceHeader] = useState("");
  const [invoiceFooter, setInvoiceFooter] = useState("");
  const [savedCustom, setSavedCustom] = useState(false);
  const [userPlan, setUserPlan] = useState("STARTER");

  useEffect(() => {
    // Load company data
    fetch("/api/settings/company")
      .then((r) => r.json())
      .then((data) => {
        if (data.name) {
          setCompanyName(data.name || "");
          setLegalName(data.legalName || "");
          setRegistrationNo(data.registrationNo || "");
          setTaxId(data.taxId || "");
          setCity(data.city || "");
          setPhone(data.phone || "");
          setEmail(data.email || "");
          setWebsite(data.website || "");
          setCompanyCurrency(data.currency || "XAF");
        }
      })
      .catch(() => {});

    // Load subscription plan
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((data) => {
        setUserPlan(data.plan || "STARTER");
      })
      .catch(() => {});

    // Load profile data
    fetch("/api/settings/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.name) {
          setProfileName(data.name || "");
          setProfileEmail(data.email || "");
          setUserRole(data.role || "");
          setUserCreatedAt(data.createdAt || "");
        }
      })
      .catch(() => {});

    // Load bank accounts
    fetch("/api/treasury")
      .then((r) => r.json())
      .then((data) => {
        setAccounts(data.accounts || []);
      })
      .catch(() => {});
  }, []);

  async function handleSaveCompany(e: React.FormEvent) {
    e.preventDefault();
    setSavingCompany(true);
    try {
      const response = await fetch("/api/settings/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          legalName,
          registrationNo,
          taxId,
          city,
          phone,
          email,
          website,
          currency: companyCurrency,
        }),
      });
      if (response.ok) {
        setCompanyError("");
        setSavedCompany(true);
        setTimeout(() => setSavedCompany(false), 3000);
      } else {
        const data = await response.json().catch(() => ({}));
        setCompanyError(data.error || "Impossible d'enregistrer les modifications");
      }
    } finally {
      setSavingCompany(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword !== confirmNewPassword) {
      setPasswordError("Les mots de passe ne correspondent pas");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (response.ok) {
        setPasswordSuccess(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
      } else {
        const err = await response.json();
        setPasswordError(err.error || "Erreur lors du changement");
      }
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess(false);
    setSavingProfile(true);

    try {
      const response = await fetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profileName, email: profileEmail }),
      });

      if (response.ok) {
        setProfileSuccess(true);
        setEditingProfile(false);
        setTimeout(() => setProfileSuccess(false), 3000);
      } else {
        const err = await response.json();
        setProfileError(err.error || "Erreur lors de la mise à jour");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  const isDemo = session?.user?.email === DEMO_EMAIL;

  const roleLabels: Record<string, string> = {
    ADMIN: "Administrateur",
    ACCOUNTANT: "Comptable",
    VIEWER: "Lecteur",
  };

  return (
    <div className="flex flex-col gap-4">
      <Header title="Paramètres" subtitle="Configuration de votre espace" />
      <div>
        {isDemo && (
          <div className="flex items-center gap-3 p-4 mb-6 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Mode Démonstration</p>
              <p className="text-xs text-amber-400/70">
                Vous utilisez un compte démo en lecture seule. Créez votre propre compte pour modifier les paramètres.
              </p>
            </div>
          </div>
        )}
        <Tabs defaultValue="company">
          <TabsList className="w-full flex overflow-x-auto scrollbar-hide h-auto flex-wrap sm:flex-nowrap gap-1 p-1">
            <TabsTrigger value="company" className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5">
              <Building2 className="w-4 h-4 hidden sm:block" />
              Entreprise
            </TabsTrigger>
            <TabsTrigger value="fiscalite" className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5">
              <Shield className="w-4 h-4 hidden sm:block" />
              Fiscalité
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5">
              <Landmark className="w-4 h-4 hidden sm:block" />
              <span className="sm:hidden">Comptes</span>
              <span className="hidden sm:inline">Comptes bancaires</span>
            </TabsTrigger>
            <TabsTrigger value="customization" className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5">
              <Palette className="w-4 h-4 hidden sm:block" />
              <span className="sm:hidden">Perso.</span>
              <span className="hidden sm:inline">Personnalisation</span>
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5">
              <User className="w-4 h-4 hidden sm:block" />
              <span className="sm:hidden">Profil</span>
              <span className="hidden sm:inline">Mon profil</span>
            </TabsTrigger>
          </TabsList>

          {/* Company tab */}
          <TabsContent value="company">
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">
                  Informations de l&apos;entreprise
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveCompany} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nom commercial *</Label>
                      <Input
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Raison sociale</Label>
                      <Input
                        value={legalName}
                        onChange={(e) => setLegalName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>N° RCCM</Label>
                      <Input
                        placeholder="RC/YAO/..."
                        value={registrationNo}
                        onChange={(e) => setRegistrationNo(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>NIU</Label>
                      <Input
                        placeholder="Numéro d'Identification Unique"
                        value={taxId}
                        onChange={(e) => setTaxId(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Ville</Label>
                      <Input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Téléphone</Label>
                      <Input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email entreprise</Label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Site web</Label>
                      <Input
                        placeholder="https://www.entreprise.cm"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Devise par défaut</Label>
                      <Select value={companyCurrency} onValueChange={setCompanyCurrency}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCY_OPTIONS.map((c) => (
                            <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Proposée par défaut sur les nouvelles factures, devis et dépenses.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <Button type="submit" disabled={savingCompany || isDemo}>
                      {savingCompany ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {isDemo ? "Lecture seule (démo)" : "Enregistrer"}
                    </Button>
                    {savedCompany && (
                      <span className="text-sm text-green-600">
                        Modifications enregistrées !
                      </span>
                    )}
                    {companyError && (
                      <span className="text-sm text-red-600">{companyError}</span>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Fiscalité tab */}
          <TabsContent value="fiscalite">
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">
                  Paramètres fiscaux
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                    <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">
                      TVA - Taxe sur la Valeur Ajoutée
                    </p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">19,25%</p>
                    <p className="text-xs text-blue-500 mt-1">Taux légal en vigueur au Cameroun</p>
                  </div>
                  <div className="p-4 bg-orange-500/10 rounded-xl border border-orange-500/20">
                    <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 mb-2">
                      IS - Impôt sur les Sociétés
                    </p>
                    <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">33%</p>
                    <p className="text-xs text-orange-500 mt-1">Taux appliqué sur le bénéfice net</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-foreground">
                    Calendrier fiscal
                  </p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex justify-between p-3 bg-muted/50 rounded">
                      <span>Déclaration TVA mensuelle</span>
                      <span className="font-medium">
                        15 du mois suivant
                      </span>
                    </div>
                    <div className="flex justify-between p-3 bg-muted/50 rounded">
                      <span>Déclaration IS annuelle</span>
                      <span className="font-medium">31 mars</span>
                    </div>
                    <div className="flex justify-between p-3 bg-muted/50 rounded">
                      <span>Patente professionnelle</span>
                      <span className="font-medium">1er trimestre</span>
                    </div>
                  </div>
                </div>
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm text-amber-700 dark:text-amber-400">
                  <strong>Note :</strong> Les taux fiscaux sont ceux en vigueur au Cameroun conformément au Code Général des Impôts. Consultez la DGI pour toute mise à jour.
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bank accounts tab */}
          <TabsContent value="accounts">
            <Card className="mt-4">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Comptes bancaires</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => (window.location.href = "/treasury")}
                >
                  Gérer la trésorerie
                </Button>
              </CardHeader>
              <CardContent>
                {accounts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucun compte configuré.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                      >
                        <div>
                          <p className="text-sm font-medium">{acc.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {acc.type}
                            {acc.bankName && ` · ${acc.bankName}`}
                            {acc.isDefault && " · Compte principal"}
                          </p>
                        </div>
                        <p className="font-bold text-sm">
                          {formatCurrency(acc.balance, acc.currency)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Personnalisation tab */}
          <TabsContent value="customization">
            {/* Apparence — accessible à tous les plans */}
            <AppearanceSection />

            {/* Barre latérale — accessible à tous les plans */}
            <SidebarCustomizationSection />

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Personnalisation des documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userPlan !== "MAX" ? (
                  <div className="text-center py-8 space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                      <Palette className="w-8 h-8 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">Fonctionnalité réservée au plan Max</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Passez au plan Max pour personnaliser vos factures, couleurs et modèles.
                      </p>
                    </div>
                    <Button
                      onClick={() => window.location.href = "/subscription"}
                      className="bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      Passer au plan Max
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Couleur principale */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">Couleur principale</h3>
                      <p className="text-xs text-muted-foreground">Couleur utilisée sur vos factures et documents.</p>
                      <div className="flex items-center gap-4">
                        <input
                          type="color"
                          value={primaryColor}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                          className="w-12 h-12 rounded-lg cursor-pointer border border-border"
                        />
                        <div className="flex gap-2">
                          {["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"].map((color) => (
                            <button
                              key={color}
                              onClick={() => setPrimaryColor(color)}
                              className={`w-8 h-8 rounded-full border-2 transition-all ${
                                primaryColor === color ? "border-white scale-110" : "border-transparent"
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                        <Input
                          value={primaryColor}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                          className="w-28 h-10 text-sm"
                        />
                      </div>
                    </div>

                    <Separator />

                    {/* Logo entreprise */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">Logo sur les factures</h3>
                      <p className="text-xs text-muted-foreground">Votre logo sera affiché en en-tête de chaque facture PDF.</p>
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-muted/30">
                          <p className="text-xs text-muted-foreground text-center">Logo</p>
                        </div>
                        <Button variant="outline" size="sm">
                          Importer un logo
                        </Button>
                      </div>
                    </div>

                    <Separator />

                    {/* En-tête / pied de facture */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">En-tête personnalisé (factures)</Label>
                        <textarea
                          placeholder="Ex: Merci pour votre confiance..."
                          value={invoiceHeader}
                          onChange={(e) => setInvoiceHeader(e.target.value)}
                          rows={3}
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Pied de page personnalisé</Label>
                        <textarea
                          placeholder="Ex: Conditions de paiement par défaut..."
                          value={invoiceFooter}
                          onChange={(e) => setInvoiceFooter(e.target.value)}
                          rows={3}
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <Separator />

                    {/* Modèle de facture */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">Modèle de facture</h3>
                      <div className="grid grid-cols-3 gap-4">
                        {["Classique", "Moderne", "Minimal"].map((tpl) => (
                          <div
                            key={tpl}
                            className="border border-border rounded-xl p-4 text-center cursor-pointer hover:border-emerald-500/50 transition-colors"
                          >
                            <div className="h-24 bg-muted/30 rounded-lg mb-2 flex items-center justify-center">
                              <p className="text-xs text-muted-foreground">{tpl}</p>
                            </div>
                            <p className="text-xs font-medium text-foreground">{tpl}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        onClick={() => {
                          setSavedCustom(true);
                          setTimeout(() => setSavedCustom(false), 3000);
                        }}
                      >
                        <Save className="w-4 h-4 mr-2" />
                        Enregistrer la personnalisation
                      </Button>
                      {savedCustom && (
                        <span className="text-sm text-green-600">
                          Personnalisation enregistrée !
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile tab */}
          <TabsContent value="profile">
            <div className="mt-4 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">
                    Informations du compte
                  </CardTitle>
                  {!editingProfile ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingProfile(true)}
                      disabled={isDemo}
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      {isDemo ? "Lecture seule" : "Modifier"}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingProfile(false);
                        setProfileError("");
                        // Reset to current values
                        setProfileName(session?.user?.name || profileName);
                        setProfileEmail(session?.user?.email || profileEmail);
                      }}
                    >
                      Annuler
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {profileError && (
                    <div className="text-sm text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl mb-4">
                      {profileError}
                    </div>
                  )}
                  {profileSuccess && (
                    <div className="text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl mb-4 flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      Profil mis à jour avec succès !
                    </div>
                  )}

                  {editingProfile ? (
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Nom complet *</Label>
                          <Input
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="Votre nom"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Adresse email *</Label>
                          <Input
                            type="email"
                            value={profileEmail}
                            onChange={(e) => setProfileEmail(e.target.value)}
                            placeholder="votre@email.com"
                            required
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-3 pt-2">
                        <Button type="submit" disabled={savingProfile}>
                          {savingProfile ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-2" />
                          )}
                          Enregistrer
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground uppercase">
                          Nom
                        </Label>
                        <p className="text-sm font-medium mt-1">
                          {profileName || session?.user?.name || "—"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground uppercase">
                          Email
                        </Label>
                        <p className="text-sm font-medium mt-1">
                          {profileEmail || session?.user?.email || "—"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground uppercase">
                          Rôle
                        </Label>
                        <p className="text-sm font-medium mt-1">
                          {roleLabels[userRole] || userRole || "Utilisateur"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground uppercase">
                          Membre depuis
                        </Label>
                        <p className="text-sm font-medium mt-1">
                          {userCreatedAt ? new Date(userCreatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—"}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Changer le mot de passe
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleChangePassword}
                    className="space-y-4 max-w-sm"
                  >
                    {passwordError && (
                      <div className="text-sm text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
                        {passwordError}
                      </div>
                    )}
                    {passwordSuccess && (
                      <div className="text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">
                        Mot de passe modifié avec succès !
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Mot de passe actuel</Label>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Nouveau mot de passe</Label>
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Confirmer le nouveau mot de passe</Label>
                      <Input
                        type="password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" disabled={savingPassword || isDemo}>
                      {savingPassword && (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      )}
                      {isDemo ? "Non disponible (démo)" : "Modifier le mot de passe"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
