import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Home, Sparkles, Palette, Banknote, ArrowRight, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const Landing = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate("/dashboard");
    } else {
      navigate("/auth");
    }
  };

  return (
    <div className="min-h-screen gradient-hero">
      {/* Decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-secondary/20 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between glass rounded-2xl px-6 py-4 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shadow-glow">
              <Home className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">DesignMind AI</span>
          </div>
          <Button onClick={handleGetStarted} className="shadow-soft hover:shadow-card transition-all duration-300">
            {isAuthenticated ? "Go to Dashboard" : "Sign In"}
          </Button>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 container mx-auto px-4 pt-16 pb-24 text-center">
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 bg-accent/15 text-accent-foreground px-5 py-2.5 rounded-full text-sm font-medium border border-accent/20 shadow-soft">
            <Sparkles className="w-4 h-4 text-accent" />
            AI-Powered Interior Design
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-foreground leading-[1.1] tracking-tight text-balance">
            Transform Your Space with
            <span className="block mt-2 bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
              AI Design Intelligence
            </span>
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Upload photos of your room and get instant AI-powered design suggestions, 
            color analysis, and budget recommendations tailored to your style.
          </p>

          {!isAuthenticated && (
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button 
                size="lg" 
                onClick={handleGetStarted} 
                className="text-lg px-8 h-14 shadow-glow hover:shadow-card transition-all duration-300 group"
              >
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <p className="text-sm text-muted-foreground">No credit card required</p>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 container mx-auto px-4 py-20">
        <div className="text-center mb-16 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Everything you need to design beautifully
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Powered by advanced AI to give you professional interior design recommendations
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {[
            {
              icon: Sparkles,
              iconBg: "bg-primary/10",
              iconColor: "text-primary",
              title: "AI Design Suggestions",
              description: "Get personalized interior design recommendations based on your room's current style and layout.",
              delay: "0.3s"
            },
            {
              icon: Palette,
              iconBg: "bg-accent/15",
              iconColor: "text-accent",
              title: "Color Analysis",
              description: "Discover your room's color palette and get expert suggestions for perfect color combinations.",
              delay: "0.4s"
            },
            {
              icon: Banknote,
              iconBg: "bg-secondary",
              iconColor: "text-secondary-foreground",
              title: "Budget Planning",
              description: "Get product recommendations and cost breakdowns in PKR, tailored to your budget.",
              delay: "0.5s"
            }
          ].map((feature, index) => (
            <div 
              key={index}
              className="group bg-card rounded-2xl p-8 shadow-soft border border-border/50 hover:shadow-card hover:border-border transition-all duration-500 animate-fade-in-up"
              style={{ animationDelay: feature.delay }}
            >
              <div className={`w-14 h-14 ${feature.iconBg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className={`w-7 h-7 ${feature.iconColor}`} />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-card-foreground">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative z-10 container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto glass rounded-3xl p-10 shadow-card border border-border/50">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { number: "10K+", label: "Rooms Designed" },
              { number: "95%", label: "Satisfaction Rate" },
              { number: "50+", label: "Design Styles" },
              { number: "24/7", label: "AI Available" },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{stat.number}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="relative z-10 container mx-auto px-4 py-20">
          <div className="relative overflow-hidden gradient-accent rounded-3xl p-12 md:p-16 text-center text-primary-foreground shadow-glow max-w-5xl mx-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-transparent to-accent/20" />
            <div className="relative z-10">
              <Layers className="w-16 h-16 mx-auto mb-6 opacity-90" />
              <h2 className="text-4xl md:text-5xl font-bold mb-4">Ready to Transform Your Space?</h2>
              <p className="text-lg mb-10 opacity-90 max-w-2xl mx-auto">
                Join thousands of homeowners using AI to create their dream interiors
              </p>
              <Button 
                size="lg" 
                variant="secondary"
                onClick={handleGetStarted}
                className="text-lg px-10 h-14 shadow-card hover:scale-105 transition-transform duration-300"
              >
                Create Free Account
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="relative z-10 container mx-auto px-4 py-10 border-t border-border/50">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg gradient-accent flex items-center justify-center">
              <Home className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">DesignMind AI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2025 DesignMind AI. Transform your space with intelligence.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;