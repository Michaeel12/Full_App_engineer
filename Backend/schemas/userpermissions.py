from pydantic import BaseModel
from typing import Optional


class UserPermissionsBase(BaseModel):
    can_create_ticket: bool = True
    can_view_ticket: bool = True
    can_edit_ticket: bool = False
    can_delete_ticket: bool = False
    can_assign_ticket: bool = False
    can_add_guides: bool = False
    can_change_password: bool = True
    can_change_username: bool = False
    can_see_IP_address: bool = False
    can_add_group_tickets: bool = False
    can_view_SLA: bool = False

class UserPermissionsCreate(UserPermissionsBase):
    user_id: int
    
class UserPermissionsUpdate(UserPermissionsBase):
    can_create_ticket: bool = True
    can_view_ticket: bool = True
    can_edit_ticket: bool = False
    can_delete_ticket: bool = False
    can_assign_ticket: bool = False
    can_add_guides: bool = False
    can_change_password: bool = True
    can_change_username: bool = False
    can_see_IP_address: bool = False
    can_add_group_tickets: bool = False
    can_view_SLA: bool = False

class UserPermissionsRead(UserPermissionsBase):
    id: int
    user_id: int
    can_create_ticket: bool = True
    can_view_ticket: bool = True
    can_edit_ticket: bool = False
    can_delete_ticket: bool = False
    can_assign_ticket: bool = False
    can_add_guides: bool = False
    can_change_password: bool = True
    can_change_username: bool = False
    can_see_IP_address: bool = False
    can_add_group_tickets: bool = False
    can_view_SLA: bool = False

    class Config:
        orm_mode = True