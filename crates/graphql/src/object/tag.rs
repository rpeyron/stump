use crate::data::CoreContext;
use async_graphql::{ComplexObject, Context, Result, SimpleObject};
use models::entity::{media_tag, tag};
use sea_orm::{EntityTrait, prelude::*};

#[derive(Debug, SimpleObject, PartialEq, Eq)]
#[graphql(complex)]
pub struct Tag {
	#[graphql(flatten)]
	pub model: tag::Model,
}

#[ComplexObject]
impl Tag {
	async fn media_count(&self, ctx: &Context<'_>) -> Result<Option<u64>> {
		let conn = ctx.data::<CoreContext>()?.conn.as_ref();
		let count = media_tag::Entity::find()
			.filter(media_tag::Column::TagId.eq(self.model.id))
			.count(conn)
			.await?;

		Ok(Some(count))
	}
}

impl From<tag::Model> for Tag {
	fn from(entity: tag::Model) -> Self {
		Self { model: entity }
	}
}
