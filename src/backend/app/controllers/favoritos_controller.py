"""Favoritos autenticados, vinculados ao comprador e ao perfil comercial."""
from fastapi import APIRouter, Depends, HTTPException
from app.database import supabase
from app.services.auth_service import obter_usuario_atual

router = APIRouter(prefix="/favoritos", tags=["Vendedores favoritos"])

def comprador_autorizado(usuario: dict):
    if usuario.get("papel") not in ("comprador", "ambos"):
        raise HTTPException(403, "Somente compradores podem favoritar vendedores.")
    return usuario

@router.get("")
def listar_favoritos(usuario: dict = Depends(obter_usuario_atual)):
    comprador_autorizado(usuario)
    res = (supabase.table("vendedores_favoritos").select("vendedor_id")
           .eq("comprador_id", usuario["id"]).execute())
    return {"vendedores_ids": [r["vendedor_id"] for r in (res.data or [])]}

@router.post("/{vendedor_id}")
def favoritar(vendedor_id: str, usuario: dict = Depends(obter_usuario_atual)):
    comprador_autorizado(usuario)
    perfil = (supabase.table("perfis_vendedor").select("id,usuario_id")
              .eq("id", vendedor_id).limit(1).execute()).data
    if not perfil:
        raise HTTPException(404, "Vendedor não encontrado.")
    if str(perfil[0]["usuario_id"]) == str(usuario["id"]):
        raise HTTPException(400, "Você não pode favoritar a si mesmo.")
    supabase.table("vendedores_favoritos").upsert({
      "comprador_id": usuario["id"], "vendedor_id": vendedor_id
    }, on_conflict="comprador_id,vendedor_id").execute()
    return {"favorito": True}

@router.delete("/{vendedor_id}")
def desfavoritar(vendedor_id: str, usuario: dict = Depends(obter_usuario_atual)):
    comprador_autorizado(usuario)
    (supabase.table("vendedores_favoritos").delete()
     .eq("comprador_id", usuario["id"]).eq("vendedor_id", vendedor_id).execute())
    return {"favorito": False}
